import { Outlet, useMatch } from "react-router-dom";
import { Footer } from "./Footer";
import styles from "./Layout.module.css";
import { Toolbar } from "./Toolbar";

export function Layout() {
  // the review is sized to fit the window exactly, a footer would make it scroll
  const reviewing = useMatch("/review/:gameId");

  return (
    <>
      <Toolbar />
      <main className={styles.main}>
        <Outlet />
      </main>
      {!reviewing && <Footer />}
    </>
  );
}
