export default function AppLayout({ children }: LayoutProps<"/">) {
  return <div className="flex flex-1 flex-col bg-frame">{children}</div>;
}
