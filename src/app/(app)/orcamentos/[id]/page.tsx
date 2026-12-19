import { QuoteEditor } from "@/components/quotes/quote-editor";
export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuoteEditor key={id} id={id} />;
}
