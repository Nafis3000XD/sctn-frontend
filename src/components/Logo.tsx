export default function Logo({ className = 'size-24' }: { className?: string }) {
  return (
    <img
      src={import.meta.env.BASE_URL + 'sctn-brand.png'}
      alt="Smart Citizen Trust Network"
      width={640}
      height={640}
      className={className + ' shrink-0 object-contain'}
      decoding="async"
    />
  );
}
