import PropTypes from 'prop-types'

export default function Logo ({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox='0 0 32 32' aria-hidden>
      <rect x='1' y='14' width='30' height='4' rx='2' fill='#8a979e' />
      <rect x='6' y='5' width='7' height='22' rx='3' fill='#ff6a3d' />
      <rect x='19' y='5' width='7' height='22' rx='3' fill='#1d2b33' />
    </svg>
  )
}

Logo.propTypes = { size: PropTypes.number }
