import { Star } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import SampleBadge from '../common/SampleBadge';

const sampleReviews = [
  {
    name: 'Sample Customer 01',
    rating: 5,
    text: 'The team helped me compare products and understand which option suited my needs.',
  },
  {
    name: 'Sample Customer 02',
    rating: 5,
    text: 'I appreciated the clear product information and helpful support with my questions.',
  },
  {
    name: 'Sample Customer 03',
    rating: 4,
    text: 'A straightforward shopping experience, with useful advice when I needed it.',
  },
];

export default function TestimonialsSection() {
  return (
    <section aria-labelledby="testimonials-title" className="bg-surface py-12 sm:py-16">
      <div className="container-page">
        <SectionHeading
          id="testimonials-title"
          title="What shoppers say"
          description="Sample review previews—replace these with verified customer feedback before publishing."
          action={<SampleBadge>Preview only</SampleBadge>}
        />

        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sampleReviews.map((review) => (
            <li key={review.name}>
              <figure className="flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-5 shadow-card sm:p-6">
                <div
                  role="img"
                  aria-label={`${review.rating} out of 5 stars`}
                  className="flex items-center gap-1 text-brand"
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={18}
                      fill={index < review.rating ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink/85">
                  “{review.text}”
                </blockquote>
                <figcaption className="mt-5 border-t border-ink/10 pt-4">
                  <span className="block font-semibold text-ink">{review.name}</span>
                  <span className="mt-1 block text-xs text-ink/60">Sample reviewer</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
