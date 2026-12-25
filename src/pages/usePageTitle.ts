import { useEffect } from "react";

// whatever index.html says, thats the one for the home page
const HOME_TITLE = document.title;

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} - Exclam` : HOME_TITLE;
  }, [title]);
}
