/** Re-mounts on every navigation, giving each page a spring-eased entrance transition. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
