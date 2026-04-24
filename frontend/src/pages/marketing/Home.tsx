import { Mission } from "./LandingComponents/Mission";
import { AttackVectors } from "./LandingComponents/AttackVectors";
import ScrollZoomCards from "./LandingComponents/ScrollZoomCards";
import { ShowcaseIDE } from "./LandingComponents/ShowcaseIDE";
import { Hero } from "./LandingComponents/Hero";
import { LandingFooter } from "../../components/pre_login/LandingFooter";
import { useAuth } from "../../contexts/AuthContext";

export default function Home() {
  const { isLoggedIn } = useAuth();

  return (
    <div className="bg-bg min-h-screen">
      <main>
        <Hero isLoggedIn={isLoggedIn} />
        <Mission />
        <AttackVectors />
        <ScrollZoomCards />
        <ShowcaseIDE />
      </main>
      <LandingFooter />
    </div>
  );
}
