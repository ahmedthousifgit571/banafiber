import { contact, quote, site } from "@/content/site";
import { Heading } from "./Heading";
import { QuoteForm } from "./QuoteForm";
export function Quote({ page = false, details = true }: { page?: boolean; details?: boolean }) {
  return <section className="quote" data-tone="light" id="quote"><div className="quote-head"><Heading as={page ? "h1" : "h2"}>{quote.heading}</Heading><p className="lead">{quote.text}</p>{details && <address className="direct"><a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a><a href={`mailto:${site.email}`}>{site.email}</a><a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">{contact.whatsappText}</a><p>{site.address.map((l) => <span key={l}>{l}</span>)}</p></address>}</div><QuoteForm /></section>;
}
