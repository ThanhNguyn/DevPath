import { Link } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { DemoChip } from '../components/DemoChip'
import { DEMO_ONBOARDING_STEPS } from '../demo/data'

export function OnboardingPage() {
  return (
    <main className="band band-field onboarding-screen">
      <div className="shell onboarding-shell">
        <div className="onboarding-top">
          <Link to="/" className="brand brand-on-field">
            <BrandMark className="brand-mark" />
            <span className="brand-name">DevPath</span>
            <span className="brand-sub">Bản đồ năng lực</span>
          </Link>
          <DemoChip className="demo-chip-on-dark" />
        </div>

        <div className="onboarding-grid">
          <div className="onboarding-lead">
            <p className="kicker kicker-on-dark">Onboarding · chạy một lần</p>
            <h1 className="page-title page-title-on-dark">
              Bắt đầu từ <span className="hl">bằng chứng</span>, không từ cảm giác đã hiểu.
            </h1>
            <p className="band-lead">
              Onboarding gồm 4 bước để DevPath biết bạn đang ở đâu, rồi sinh bản đồ năng lực và
              cửa sổ học đầu tiên. Bản demo chưa chạy chẩn đoán thật — bạn có thể xem trước bản đồ
              và Today với dữ liệu minh hoạ có dán nhãn.
            </p>
            <div className="action-row">
              <Link className="btn btn-primary btn-on-field" to="/">
                Vào Today
              </Link>
              <Link className="btn btn-secondary btn-on-field-ghost" to="/roadmap">
                Xem bản đồ năng lực
              </Link>
            </div>
            <p className="onboarding-note">
              Chưa có tài khoản hay dữ liệu nào được gửi đi. Mọi thao tác trong bản demo chỉ nằm
              trên máy này.
            </p>
          </div>

          <ol className="onboarding-steps" aria-label="Các bước onboarding">
            {DEMO_ONBOARDING_STEPS.map((step) => (
              <li key={step.index} className="onboarding-step">
                <span className="onboarding-step-index" aria-hidden="true">
                  {step.index}
                </span>
                <div className="onboarding-step-body">
                  <h2 className="onboarding-step-title">{step.title}</h2>
                  <p className="onboarding-step-detail">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </main>
  )
}
