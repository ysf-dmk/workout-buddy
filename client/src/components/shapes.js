import PropTypes from 'prop-types'

// Shared PropTypes shapes for API objects.
export const templateShape = PropTypes.shape({
  id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  name: PropTypes.string.isRequired,
  exercises: PropTypes.arrayOf(PropTypes.shape({
    exerciseId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    muscleGroup: PropTypes.string,
    name: PropTypes.string,
    nameFr: PropTypes.string
  })).isRequired
})
