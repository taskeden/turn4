import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import Layout from "./components/Layout";
import { ThemeProvider } from "./contexts/ThemeContext";
import Claim from "./pages/Claim";
import Dashboard from "./pages/Dashboard";
import DriverProfile from "./pages/DriverProfile";
import Drivers from "./pages/Drivers";
import EventForm from "./pages/EventForm";
import FanDashboard from "./pages/FanDashboard";
import Feed from "./pages/Feed";
import Home from "./pages/Home";
import Leaderboard from "./pages/Leaderboard";
import LiveResults from "./pages/LiveResults";
import Admin from "./pages/Admin";
import EventGallery from "./pages/EventGallery";
import HeadToHead from "./pages/HeadToHead";
import Onboarding from "./pages/Onboarding";
import TrackSchedule from "./pages/TrackSchedule";
import ProfileEditor from "./pages/ProfileEditor";
import ResultsEntry from "./pages/ResultsEntry";
import Search from "./pages/Search";
import TrackForm from "./pages/TrackForm";
import TrackOwnerDashboard from "./pages/TrackOwnerDashboard";
import TrackPage from "./pages/TrackPage";
import Tracks from "./pages/Tracks";
import TrophyDesigner from "./pages/TrophyDesigner";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/onboarding" component={Onboarding} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/dashboard/profile" component={ProfileEditor} />
        <Route path="/dashboard/fan" component={FanDashboard} />
        <Route path="/dashboard/track-owner" component={TrackOwnerDashboard} />
        <Route path="/claim" component={Claim} />
        <Route path="/drivers" component={Drivers} />
        <Route path="/driver/:slug" component={DriverProfile} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/tracks" component={Tracks} />
        <Route path="/track/new" component={TrackForm} />
        <Route path="/track/:slug" component={TrackPage} />
        <Route path="/track/:slug/results" component={ResultsEntry} />
        <Route path="/track/:slug/live" component={LiveResults} />
        <Route path="/track/:slug/events/new" component={EventForm} />
        <Route path="/track/:slug/schedule" component={TrackSchedule} />
        <Route path="/track/:slug/gallery" component={EventGallery} />
        <Route path="/track/:slug/trophies/new" component={TrophyDesigner} />
        <Route path="/feed" component={Feed} />
        <Route path="/search" component={Search} />
        <Route path="/h2h" component={HeadToHead} />
        <Route path="/admin" component={Admin} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
