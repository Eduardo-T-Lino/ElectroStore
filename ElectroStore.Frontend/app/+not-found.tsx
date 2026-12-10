import { Footer } from '@/ui/chrome';
import { Frame, RouteAction, Screen, State } from '@/ui/components';
export default function NotFound() {
  return <Screen footer={<Footer />}><Frame><State title="Página não encontrada" description="Confira o endereço ou volte à loja.">
    <RouteAction href="/" label="Voltar ao início" />
  </State></Frame></Screen>;
}
