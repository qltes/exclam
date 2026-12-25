import { ImportBar } from "../components/library/ImportBar";
import { RecentGames } from "../components/library/RecentGames";
import { GradeGuide } from "../components/review/GradeGuide";
import { SampleReview } from "../components/review/SampleReview";
import styles from "./HomePage.module.css";
import { usePageTitle } from "./usePageTitle";

export function HomePage() {
  usePageTitle();

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.intro}>
          <h1 className="text-large-title">
            Find the move that lost you the game
          </h1>
          <p className={styles.tagline}>
            Free, unlimited game review. Runs on your device.
          </p>
          <div className={styles.import}>
            <ImportBar />
          </div>
          <p className={styles.privacy}>Your games are never uploaded.</p>
        </div>
        <SampleReview />
      </div>
      <RecentGames />
      <GradeGuide />
    </div>
  );
}
