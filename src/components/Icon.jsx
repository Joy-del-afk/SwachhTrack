import camera from 'lucide-static/icons/camera.svg?raw'
import check from 'lucide-static/icons/check.svg?raw'
import drain from 'lucide-static/icons/droplets.svg?raw'
import dumping from 'lucide-static/icons/construction.svg?raw'
import list from 'lucide-static/icons/list-checks.svg?raw'
import locate from 'lucide-static/icons/locate-fixed.svg?raw'
import map from 'lucide-static/icons/map.svg?raw'
import overflowing from 'lucide-static/icons/trash-2.svg?raw'
import plus from 'lucide-static/icons/plus.svg?raw'
import uncollected from 'lucide-static/icons/package-open.svg?raw'
import minus from 'lucide-static/icons/minus.svg?raw'
import search from 'lucide-static/icons/search.svg?raw'
import truck from 'lucide-static/icons/truck.svg?raw'
import recycle from 'lucide-static/icons/recycle.svg?raw'
import trophy from 'lucide-static/icons/trophy.svg?raw'
import route from 'lucide-static/icons/route.svg?raw'
import play from 'lucide-static/icons/play.svg?raw'
import pause from 'lucide-static/icons/pause.svg?raw'
import siren from 'lucide-static/icons/siren.svg?raw'
import blocked from 'lucide-static/icons/octagon-x.svg?raw'
import team from 'lucide-static/icons/hard-hat.svg?raw'
import wet from 'lucide-static/icons/leaf.svg?raw'
import dry from 'lucide-static/icons/newspaper.svg?raw'
import sanitary from 'lucide-static/icons/baby.svg?raw'
import special from 'lucide-static/icons/triangle-alert.svg?raw'
import clock from 'lucide-static/icons/clock.svg?raw'
import back from 'lucide-static/icons/rotate-ccw.svg?raw'
import bin from 'lucide-static/icons/trash.svg?raw'
import x from 'lucide-static/icons/x.svg?raw'

// Plain SVG text, so map markers (which are not React) can use the same icons.
export const icons = { camera, check, drain, dumping, list, locate, map, overflowing, plus, uncollected, x,
  minus, search, truck, recycle, trophy, route, play, pause, siren, blocked, team, wet, dry, sanitary, special, clock, back, bin,
}

export const Icon = ({ name }) => <span className="icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[name] }} />
