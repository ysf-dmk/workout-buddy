import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function NotFound () {
  const { t } = useTranslation()
  return (
    <div className='page'>
      <div className='empty'>
        <h1>404</h1>
        <p>{t('errors.notFound')}</p>
        <Link className='btn' to='/'>{t('errors.goHome')}</Link>
      </div>
    </div>
  )
}
