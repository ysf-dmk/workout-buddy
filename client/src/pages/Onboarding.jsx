import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ProfileForm from '../components/ProfileForm.jsx'
import Logo from '../components/Logo.jsx'

export default function Onboarding () {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <div className='main' style={{ paddingBottom: 48, maxWidth: 560 }}>
      <div className='page'>
        <span className='brand'><Logo /> {t('app.name')}</span>
        <div className='stack'>
          <h1>{t('onboarding.title')}</h1>
          <p className='muted'>{t('onboarding.intro')}</p>
        </div>
        <ProfileForm onSaved={() => navigate('/', { replace: true })} />
      </div>
    </div>
  )
}
