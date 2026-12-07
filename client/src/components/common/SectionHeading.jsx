export default function SectionHeading({ id, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-8">
      <div className="max-w-2xl">
        <h2 id={id} className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-base text-ink/75">{description}</p>}
      </div>
      {action}
    </div>
  );
}
