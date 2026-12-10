import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./pages/NotFound";
import Home from "./pages/Home";
import Business from "./pages/Business";

export default function App() {
  return (
    <ErrorBoundary>
      <Switch>
        <Route path="/29-eleven" component={Business} />
        <Route path="/29-eleven/" component={Business} />
        <Route path="/" component={Home} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}
