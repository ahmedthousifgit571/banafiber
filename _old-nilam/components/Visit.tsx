import { visit } from "@/content/site";
import { Heading } from "./Heading";
import { VisitForm } from "./VisitForm";

export function Visit({ page = false }: { page?: boolean }) {
  return (
    <section className="visit" data-tone="light" data-page={page || undefined} id="visit">
      <div className="visit-head"><Heading as={page ? "h1" : "h2"}>{visit.heading}</Heading><p>{visit.body}</p></div>
      <VisitForm />
    </section>
  );
}
