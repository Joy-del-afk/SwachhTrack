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
import x from 'lucide-static/icons/x.svg?raw'

// Plain SVG text, so map markers (which are not React) can use the same icons.
export const icons = { camera, check, drain, dumping, list, locate, map, overflowing, plus, uncollected, x }

export const Icon = ({ name }) => <span className="icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[name] }} />
