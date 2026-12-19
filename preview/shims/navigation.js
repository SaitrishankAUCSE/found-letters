import { useEffect, useState } from "react";
const cur = () => location.hash.slice(1) || "/";
export const usePathname = () => {
  const [p, setP] = useState(cur());
  useEffect(() => { const f = () => setP(cur()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return p.split("?")[0];
};
export const useRouter = () => ({ push: (p) => { location.hash = p; }, replace: (p) => { location.hash = p; }, back: () => history.back() });
