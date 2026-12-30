import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { EcosystemDiagram } from '../../desktop/ecosystem-diagram';

export default function EcosystemPage() {
  return <main className="ecosystem-page">
    <header><Link href="/"><ArrowLeft size={15} aria-hidden="true" /> Desktop</Link></header>
    <EcosystemDiagram />
  </main>;
}
