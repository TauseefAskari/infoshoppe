import { useId, useState } from 'react';
import { ArrowUpRight, CircleCheck, Mail, MapPin, Phone, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { site } from '../../data/site';
import InstagramMark from '../icons/InstagramMark';

const controlClassName =
  'min-h-11 w-full rounded-lg border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 placeholder:text-ink/50';

export default function ContactForm({ onSubmit, stores = [] }) {
  const id = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const web3FormsAccessKey = String(import.meta.env.VITE_WEB3FORMS_ACCESS_KEY ?? '').trim();
  const phone = site.phone || stores[0]?.phone || '';
  const email = site.email || stores[0]?.email || '';

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const payload = {
        name: String(formData.get('name') ?? '').trim(),
        email: String(formData.get('email') ?? '').trim(),
        phone: String(formData.get('phone') ?? '').trim(),
        message: String(formData.get('message') ?? '').trim(),
      };

      if (typeof onSubmit === 'function') {
        await onSubmit(payload);
      } else {
        if (!web3FormsAccessKey) {
          throw new Error('Web3Forms access key is not configured.');
        }

        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            access_key: web3FormsAccessKey,
            subject: 'New Info Shoppee website enquiry',
            from_name: 'Info Shoppee website',
            botcheck: '',
            ...payload,
          }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || 'Web3Forms rejected the submission.');
        }
      }

      form.reset();
      setFeedback({ type: 'success', message: 'Your message has been sent.' });
    } catch (error) {
      console.error('Contact form submission failed:', error);
      setFeedback({
        type: 'error',
        message: 'We could not send your message. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="contact"
      aria-labelledby={`${id}-title`}
      className="bg-surface py-12 sm:py-16"
    >
      <div className="container-page">
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl bg-white shadow-lift lg:grid-cols-[0.85fr_1.15fr]">
          <aside className="on-brand flex flex-col justify-between bg-brand p-6 text-white sm:p-9 lg:p-11">
            <div>
              <h2 id={`${id}-title`} className="max-w-sm text-3xl font-bold tracking-tight sm:text-4xl">
                Contact us
              </h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-white/90">
                Questions about a product, order or store? Send our team a message.
              </p>
            </div>

            <div className="mt-9 space-y-5">
              <Link to="/#stores" className="group flex items-start gap-3 rounded-xl p-2 -ml-2 text-white transition-colors hover:bg-white/10">
                <MapPin size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Visit us</span>
                  <span className="mt-0.5 block text-sm text-white/85">{site.city}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
                    Find a store <ArrowUpRight size={15} aria-hidden="true" />
                  </span>
                </span>
              </Link>

              {phone && (
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-3 rounded-xl p-2 -ml-2 font-semibold transition-colors hover:bg-white/10">
                  <Phone size={20} aria-hidden="true" />
                  <span>{phone}</span>
                </a>
              )}

              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-3 rounded-xl p-2 -ml-2 font-semibold transition-colors hover:bg-white/10">
                  <Mail size={20} aria-hidden="true" />
                  <span className="break-all">{email}</span>
                </a>
              )}

              <a
                href={site.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Follow Info Shoppee on Instagram, @${site.instagram.handle} (opens in a new tab)`}
                className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-white/35 px-4 py-2.5 font-semibold transition-colors hover:bg-white/10"
              >
                <InstagramMark />
                <span>@{site.instagram.handle}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </aside>

          <div className="p-6 sm:p-9 lg:p-11">
            <h3 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Send a message</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              Fill in the form and include any details that will help us understand your question.
            </p>

            <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-semibold text-ink">
                    Name
                  </label>
                  <input
                    id={`${id}-name`}
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    className={controlClassName}
                  />
                </div>

                <div>
                  <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-semibold text-ink">
                    Email
                  </label>
                  <input
                    id={`${id}-email`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    className={controlClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`${id}-phone`} className="mb-1.5 block text-sm font-semibold text-ink">
                  Phone <span className="font-normal text-ink/65">(optional)</span>
                </label>
                <input
                  id={`${id}-phone`}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  className={controlClassName}
                />
              </div>

              <div>
                <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-semibold text-ink">
                  Message
                </label>
                <textarea
                  id={`${id}-message`}
                  name="message"
                  rows={5}
                  required
                  maxLength={3000}
                  className={`${controlClassName} min-h-36 resize-y`}
                />
              </div>

              {feedback && (
                <p
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  aria-live={feedback.type === 'error' ? 'assertive' : 'polite'}
                  className="flex items-start gap-2 rounded-lg border border-ink/10 bg-surface p-3 text-sm text-ink"
                >
                  {feedback.type === 'success' ? (
                    <CircleCheck size={18} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <TriangleAlert size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  )}
                  <span>{feedback.message}</span>
                </p>
              )}

              <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isSubmitting}>
                {isSubmitting ? 'Sending message…' : 'Send message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
