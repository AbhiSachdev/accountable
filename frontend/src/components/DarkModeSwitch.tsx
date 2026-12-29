import { Moon } from 'lucide-react'
import { useState } from 'react'
import { isDark, setDark } from '../lib/darkMode'
import styles from './DarkModeSwitch.module.css'

export default function DarkModeSwitch() {
  const [on, setOn] = useState(isDark)

  function toggle() {
    setDark(!on)
    setOn(!on)
  }

  return (
    <button type="button" role="switch" aria-checked={on} className={styles.switch} onClick={toggle}>
      <Moon size={19} aria-hidden="true" />
      Dark mode
      <span className={styles.track} />
    </button>
  )
}
