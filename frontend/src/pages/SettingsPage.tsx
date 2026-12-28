import { useState, type FormEvent } from 'react'
import { Button } from '../components/Button'
import { DemoChip } from '../components/DemoChip'
import { PageHeader } from '../components/PageHeader'
import { DEMO_PROFILE } from '../demo/data'
import { useDemo } from '../demo/context'
import { BackendHealthCard } from '../features/health/BackendHealthCard'

const EXPORT_FILENAME = 'devpath-demo-export.json'

function downloadJson(filename: string, payload: unknown) {
  const text = JSON.stringify(payload, null, 2)
  const anchor = document.createElement('a')
  anchor.download = filename
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    anchor.href = url
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    return
  }
  anchor.href = `data:application/json;charset=utf-8,${encodeURIComponent(text)}`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

type ProfileFormProps = {
  profile: { goal: string; stack: string }
  onSave: (profile: { goal: string; stack: string }) => void
}

function ProfileForm({ profile, onSave }: ProfileFormProps) {
  const [goal, setGoal] = useState(profile.goal)
  const [stack, setStack] = useState(profile.stack)
  const [profileSaved, setProfileSaved] = useState(false)

  const profileDirty = goal.trim() !== profile.goal || stack.trim() !== profile.stack

  function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileSaved(false)
    if (!goal.trim() || !stack.trim()) return
    onSave({ goal: goal.trim(), stack: stack.trim() })
    setProfileSaved(true)
  }

  return (
    <form className="form-stack profile-form" onSubmit={handleSaveProfile} noValidate>
      <div className="field">
        <label htmlFor="profile-goal" className="field-label">
          Đích học
        </label>
        <input
          id="profile-goal"
          type="text"
          className="input"
          value={goal}
          onChange={(event) => {
            setGoal(event.target.value)
            setProfileSaved(false)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="profile-stack" className="field-label">
          Stack sẽ học
        </label>
        <input
          id="profile-stack"
          type="text"
          className="input"
          value={stack}
          onChange={(event) => {
            setStack(event.target.value)
            setProfileSaved(false)
          }}
        />
      </div>
      <div className="action-row">
        <Button type="submit" disabled={!goal.trim() || !stack.trim()}>
          Lưu hồ sơ
        </Button>
        {profileSaved ? (
          <span className="saved-note" role="status">
            Đã lưu hồ sơ trên máy này.
          </span>
        ) : profileDirty ? (
          <span className="meta-text">Có thay đổi chưa lưu.</span>
        ) : (
          <span className="meta-text">Đang dùng hồ sơ mặc định của bản demo.</span>
        )}
      </div>
    </form>
  )
}

export function SettingsPage() {
  const { state, saveProfile, clearDemoData } = useDemo()
  const [profileFormKey, setProfileFormKey] = useState(0)
  const [exported, setExported] = useState(false)
  const [resetDone, setResetDone] = useState(false)

  function handleExport() {
    downloadJson(EXPORT_FILENAME, {
      exportedAt: new Date().toISOString(),
      source: 'devpath-local-demo',
      note: 'Tệp mẫu gồm trạng thái minh hoạ lưu trên máy này; không chứa dữ liệu backend hay bí mật.',
      state,
    })
    setExported(true)
  }

  function handleResetDemo() {
    clearDemoData()
    setProfileFormKey((value) => value + 1)
    setResetDone(true)
  }

  return (
    <>
      <section className="band band-paper settings-head">
        <div className="shell">
          <PageHeader
            kicker={
              <span className="kicker-row">
                <span>Settings · cấu hình trên máy này</span>
                <DemoChip />
              </span>
            }
            title="Settings"
            description="Hồ sơ học, GitHub, xuất dữ liệu và kiểm tra kết nối backend. Mọi thay đổi trong bản demo chỉ lưu ở localStorage, không ghi vào backend."
          />
        </div>
      </section>

      <section className="band band-paper settings-body" aria-label="Các mục cài đặt">
        <div className="shell settings-list">
          <BackendHealthCard />

          <section className="settings-section" aria-labelledby="settings-profile-title">
            <h2 id="settings-profile-title" className="card-title">
              Hồ sơ đích &amp; stack
            </h2>
            <div className="card-body">
              <ProfileForm
                key={profileFormKey}
                profile={state.profile}
                onSave={saveProfile}
              />
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-github-title">
            <h2 id="settings-github-title" className="card-title">
              GitHub
            </h2>
            <div className="card-body">
              <div className="section-head section-head-compact">
                <p className="body-text">
                  Bản demo không kết nối GitHub và không có ô nhập token. Ở bản đầy đủ, DevPath chỉ
                  đọc repo bạn chọn để tạo <strong>giả thuyết</strong> năng lực, không phải bằng chứng.
                </p>
                <DemoChip />
              </div>
              <div className="notice">
                <p className="notice-title">Giả thuyết demo từ GitHub</p>
                <p>{DEMO_PROFILE.githubHypothesis}</p>
              </div>
              <p className="meta-text">
                Không lưu token, khoá API hay thông tin đăng nhập trong trình duyệt hoặc cơ sở dữ liệu.
              </p>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-export-title">
            <h2 id="settings-export-title" className="card-title">
              Xuất dữ liệu
            </h2>
            <div className="card-body">
              <p className="body-text">
                Tải tệp JSON gồm hồ sơ, nợ, nháp Session và tiến độ project đang lưu trên máy này.
                Đây là dữ liệu mẫu demo, không phải dữ liệu đã ghi vào backend.
              </p>
              <div className="action-row">
                <Button onClick={handleExport}>Tải JSON mẫu (demo)</Button>
                <Button variant="secondary" onClick={handleResetDemo}>
                  Đặt lại dữ liệu demo
                </Button>
                {exported ? (
                  <span className="saved-note" role="status">
                    Đã tạo tệp {EXPORT_FILENAME}.
                  </span>
                ) : null}
                {resetDone ? (
                  <span className="saved-note" role="status">
                    Đã đặt lại dữ liệu demo về mặc định.
                  </span>
                ) : null}
              </div>
              <p className="meta-text">
                Tệp xuất chỉ chứa trạng thái localStorage của bản demo ({'devpath.demo.v1'}); không
                chứa bí mật hay dữ liệu backend.
              </p>
            </div>
          </section>
        </div>
      </section>
    </>
  )
}