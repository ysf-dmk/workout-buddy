import PropTypes from 'prop-types'

// One message in the coach chat.
export default function ChatBubble ({ role, muted, children }) {
  return <div className={`bubble ${role}${muted ? ' muted' : ''}`}>{children}</div>
}

ChatBubble.propTypes = {
  role: PropTypes.string.isRequired,
  muted: PropTypes.bool,
  children: PropTypes.node
}
