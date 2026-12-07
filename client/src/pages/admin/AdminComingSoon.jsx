import { useParams } from 'react-router-dom';

export default function AdminComingSoon() {
  const { section } = useParams();
  const title = section ? section.charAt(0).toUpperCase() + section.slice(1) : 'Management';
  return (
    <section className="rounded-lg border border-ink/10 bg-white p-6">
      <h1 className="text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-3 text-sm text-ink/65">The backend API is available for this section. The management interface is ready to be connected to it.</p>
    </section>
  );
}
