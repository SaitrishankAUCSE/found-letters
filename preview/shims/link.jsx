export default function Link({ href, children, ...p }) { return <a href={"#" + href} {...p}>{children}</a>; }
