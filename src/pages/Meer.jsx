import { Titel } from '../components/ui.jsx'
import { HoofdMenu } from '../components/Menu.jsx'

// Op de gsm: hetzelfde menu als links op de computer (zoals "Meer" in de huidige app).
export default function Meer() {
  return (
    <div className="flex flex-col gap-3">
      <Titel>Meer</Titel>
      <HoofdMenu />
    </div>
  )
}
