#!/usr/bin/env python3
"""Prepare and upload the 31 supplied 29 Eleven product photos.

Requires Python 3, Pillow, and the project-bound manus-upload-file CLI.
Default: convert to RGB WebP (quality 84, no crop or upscale), upload both sizes
with --webdev, and write images.json. Run --prepare-only for offline conversion
or --upload-only to upload/resume from prepared-manifest.json. Existing uploads
are reused only when their local SHA-256 matches. Source files are never written.
Raw upload output and state are retained in the temporary assets directory.

Examples:
    python3 scripts/prepare-business-images.py
    python3 scripts/prepare-business-images.py --prepare-only
    python3 scripts/prepare-business-images.py --upload-only
    python3 scripts/prepare-business-images.py --upload-only --import-upload-log LOG
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageOps

DEFAULT_PROJECT = Path('/home/ubuntu/winefolio')
DEFAULT_INVENTORY = Path('/home/ubuntu/29eleven-prep/inventory.json')
DEFAULT_SOURCES = Path('/home/ubuntu/upload')
DEFAULT_ASSETS = Path('/home/ubuntu/29eleven-prep/assets')
SUCCESS = re.compile(r'^\[SUCCESS\] (.+) -> (/manus-storage/public/[^\s?#]+)$', re.MULTILINE)
PUBLIC_PATH = re.compile(r'/manus-storage/public/[A-Za-z0-9_./%-]+\Z')


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def save_json(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + '\n', encoding='utf-8')


def load_inventory(args: argparse.Namespace) -> list[dict]:
    inventory = json.loads(args.inventory.read_text(encoding='utf-8'))
    ids = [str(item['id']) for item in inventory]
    if len(ids) != 31 or len(set(ids)) != 31 or any(not key.isdigit() for key in ids):
        raise ValueError('Inventory must contain 31 unique numeric image ids.')
    for item in inventory:
        for filename in set(item.get('files', [])) | {item['filename']}:
            source = (args.sources / filename).resolve()
            if source.parent != args.sources.resolve() or not source.is_file():
                raise ValueError(f'Invalid or missing source file: {filename}')
    return inventory


def verify_originals(args: argparse.Namespace) -> int:
    sources = json.loads((args.assets / 'original-checksums.json').read_text(encoding='utf-8'))
    for filename, digest in sources.items():
        if sha256(args.sources / filename) != digest:
            raise RuntimeError(f'Original changed since preparation: {filename}')
    return len(sources)


def prepare(args: argparse.Namespace, inventory: list[dict]) -> list[dict]:
    args.assets.mkdir(parents=True, exist_ok=True)
    filenames = sorted({name for item in inventory for name in item.get('files', [item['filename']])} | {item['filename'] for item in inventory})
    sources = {filename: sha256(args.sources / filename) for filename in filenames}
    save_json(args.assets / 'original-checksums.json', sources)
    records = []
    print(f'Preparing {len(inventory)} photos into 62 WebP files; preserving {len(sources)} original files.', flush=True)
    for index, item in enumerate(inventory, 1):
        key = str(item['id'])
        with Image.open(args.sources / item['filename']) as opened:
            raw_size = opened.size
            orientation = opened.getexif().get(274, 1)
            image = ImageOps.exif_transpose(opened).convert('RGB')
            oriented_size = image.size
            large = image.copy()
            large.thumbnail((1100, 1100), Image.Resampling.LANCZOS)
            thumb = image.copy()
            thumb.thumbnail((480, 480), Image.Resampling.LANCZOS)
            large_path = args.assets / f'29eleven-{int(key):02d}-large.webp'
            thumb_path = args.assets / f'29eleven-{int(key):02d}-thumb.webp'
            large.save(large_path, 'WEBP', quality=84, method=6)
            thumb.save(thumb_path, 'WEBP', quality=84, method=6)
            records.append({
                'id': key, 'filename': item['filename'],
                'source_width': raw_size[0], 'source_height': raw_size[1],
                'exif_orientation': orientation,
                'oriented_width': oriented_size[0], 'oriented_height': oriented_size[1],
                'large_file': str(large_path), 'thumb_file': str(thumb_path),
                'width': large.width, 'height': large.height,
                'thumb_width': thumb.width, 'thumb_height': thumb.height,
                'large_sha256': sha256(large_path), 'thumb_sha256': sha256(thumb_path),
            })
        print(f'Converted {index:02d}/{len(inventory)}: id {key}, {oriented_size[0]}x{oriented_size[1]} -> {large.width}x{large.height} / {thumb.width}x{thumb.height}', flush=True)
    verify_originals(args)
    save_json(args.assets / 'prepared-manifest.json', records)
    print('Conversion complete; all original checksums unchanged.', flush=True)
    return records


def verify_prepared(records: list[dict], inventory: list[dict]) -> dict[str, str]:
    if {row['id'] for row in records} != {str(row['id']) for row in inventory} or len(records) != 31:
        raise ValueError('Prepared manifest does not match the 31 inventory ids.')
    originals = {str(row['id']): row['filename'] for row in inventory}
    expected = {}
    for row in records:
        if row['filename'] != originals[row['id']]:
            raise ValueError(f"Source filename mismatch for id {row['id']}")
        for variant, edge in [('large', 1100), ('thumb', 480)]:
            path = Path(row[f'{variant}_file']).resolve()
            digest = sha256(path)
            if digest != row[f'{variant}_sha256']:
                raise ValueError(f'Prepared file changed: {path}')
            width_key, height_key = ('width', 'height') if variant == 'large' else ('thumb_width', 'thumb_height')
            with Image.open(path) as image:
                image.load()
                if image.format != 'WEBP' or image.mode != 'RGB' or image.size != (row[width_key], row[height_key]):
                    raise ValueError(f'Prepared format/dimensions mismatch: {path}')
                if max(image.size) > edge or image.width > row['oriented_width'] or image.height > row['oriented_height']:
                    raise ValueError(f'Prepared file exceeds max edge or was upscaled: {path}')
                if abs(image.width * row['oriented_height'] - image.height * row['oriented_width']) > max(row['oriented_width'], row['oriented_height']):
                    raise ValueError(f'Aspect ratio changed beyond pixel rounding: {path}')
            expected[str(path)] = digest
    if len(expected) != 62:
        raise ValueError('Expected 62 distinct prepared variants.')
    return expected


def parse_upload_log(text: str, expected: dict[str, str]) -> dict[str, dict]:
    """Read authoritative CLI summary paths; never fabricate or derive a key."""
    found = {}
    for filename, storage_path in SUCCESS.findall(text):
        filename = str(Path(filename).resolve())
        if filename not in expected:
            continue
        if not PUBLIC_PATH.fullmatch(storage_path):
            raise ValueError(f'Upload returned an invalid public stable path for {filename}')
        if filename in found and found[filename]['path'] != storage_path:
            raise ValueError(f'Conflicting upload summary entries for {filename}')
        found[filename] = {'path': storage_path, 'sha256': expected[filename]}
    return found


def upload(args: argparse.Namespace, records: list[dict], expected: dict[str, str]) -> None:
    state_file = args.assets / 'upload-state.json'
    state = json.loads(state_file.read_text(encoding='utf-8')) if state_file.exists() else {}
    state = {filename: row for filename, row in state.items()
             if filename in expected and row.get('sha256') == expected[filename]
             and PUBLIC_PATH.fullmatch(row.get('path', ''))}
    for log in args.import_upload_log:
        imported = parse_upload_log(log.read_text(encoding='utf-8'), expected)
        state.update(imported)
        print(f'Imported {len(imported)} authoritative paths from {log.name}.', flush=True)
    save_json(state_file, state)
    pending = [filename for filename in expected if filename not in state]
    print(f'Uploading {len(pending)}/62 variants; reusing {len(state)} checksum-matched uploads.', flush=True)
    for start in range(0, len(pending), args.batch_size):
        batch = pending[start:start + args.batch_size]
        timestamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
        log_file = args.assets / f'upload-{timestamp}.log'
        print(f'Upload batch {start // args.batch_size + 1}: {len(batch)} files ({len(state)}/62 complete).', flush=True)
        with log_file.open('w', encoding='utf-8') as log:
            process = subprocess.Popen(['manus-upload-file', '--webdev', *batch], cwd=args.project, stdout=log, stderr=subprocess.STDOUT)
            elapsed = 0
            while True:
                try:
                    returncode = process.wait(timeout=20)
                    break
                except subprocess.TimeoutExpired:
                    elapsed += 20
                    print(f'Upload batch still running ({elapsed}s); output saved in {log_file.name}.', flush=True)
                    if elapsed >= 300:
                        process.kill()
                        process.wait()
                        raise RuntimeError(f'Upload timed out; inspect {log_file} before retrying.')
        imported = parse_upload_log(log_file.read_text(encoding='utf-8'), expected)
        state.update(imported)
        save_json(state_file, state)
        missing = [filename for filename in batch if filename not in imported]
        if returncode != 0 or missing:
            raise RuntimeError(f'Upload incomplete (exit {returncode}, {len(missing)} missing paths); successful paths retained in {state_file}. Inspect {log_file}; resume with --upload-only.')
        print(f'Upload complete: {len(state)}/62 authoritative public paths retained.', flush=True)
    if len(state) != 62 or set(state) != set(expected):
        raise RuntimeError('Refusing to write images.json without all 62 successful uploads.')
    output = {}
    for row in records:
        output[row['id']] = {
            'src': state[str(Path(row['large_file']).resolve())]['path'],
            'thumb': state[str(Path(row['thumb_file']).resolve())]['path'],
            'width': row['width'], 'height': row['height'],
            'thumbWidth': row['thumb_width'], 'thumbHeight': row['thumb_height'],
        }
    if len({path for row in output.values() for path in (row['src'], row['thumb'])}) != 62:
        raise ValueError('Upload paths must be unique for all 62 variants.')
    original_count = verify_originals(args)
    output_file = args.project / 'client/src/business/images.json'
    save_json(output_file, output)
    save_json(args.assets / 'result-summary.json', {
        'photos': len(records), 'webp_variants': len(expected),
        'uploaded_public_paths': len(state), 'original_files_verified_unchanged': original_count,
        'images_json': str(output_file), 'prepared_manifest': str(args.assets / 'prepared-manifest.json'),
        'upload_state': str(state_file), 'upload_problems': [],
    })
    print(f'Done: {len(output)} images, 62 uploaded variants, {original_count} original files unchanged. Manifest: {output_file}', flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--inventory', type=Path, default=DEFAULT_INVENTORY)
    parser.add_argument('--sources', type=Path, default=DEFAULT_SOURCES)
    parser.add_argument('--assets', type=Path, default=DEFAULT_ASSETS)
    parser.add_argument('--project', type=Path, default=DEFAULT_PROJECT)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--prepare-only', action='store_true')
    mode.add_argument('--upload-only', action='store_true')
    parser.add_argument('--batch-size', type=int, default=10)
    parser.add_argument('--import-upload-log', type=Path, action='append', default=[])
    args = parser.parse_args()
    if args.batch_size < 1:
        parser.error('--batch-size must be positive')
    for name in ['inventory', 'sources', 'assets', 'project']:
        setattr(args, name, getattr(args, name).resolve())
    inventory = load_inventory(args)
    records = json.loads((args.assets / 'prepared-manifest.json').read_text(encoding='utf-8')) if args.upload_only else prepare(args, inventory)
    expected = verify_prepared(records, inventory)
    if not args.prepare_only:
        upload(args, records, expected)


if __name__ == '__main__':
    main()
