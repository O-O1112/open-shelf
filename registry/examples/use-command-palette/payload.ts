import { useEffect, useState } from "react";

export function useCommandPalette<T extends { id: string; title: string }>(items: T[]) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = items.filter((item) =>
    item.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  return { open, setOpen, query, setQuery, filtered };
}
