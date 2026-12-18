import { Link } from "react-router-dom";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p>Exclam is not affiliated with chess.com or lichess.</p>
      <Link to="/credits" className={styles.link}>
        Credits
      </Link>
    </footer>
  );
}
