import { useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { DemoChip } from '../components/DemoChip'
import { EmptyState } from '../components/EmptyState'
import { EvidenceRuler } from '../components/EvidenceRuler'
import {
  PROJECT_STATUS_LABELS,
  MIN_INTERVIEW_ANSWER,
  deriveProjectStatus,
  findDemoProject,
} from '../demo/projects'
import { useDemo } from '../demo/context'
import { formatDate } from '../lib/status'

type SubmitErrors = {
  repoUrl?: string
  commitRef?: string
  liveUrl?: string
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\/[^\s/]+\.[^\s/]+/i.test(value.trim())
}

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const project = findDemoProject(projectId)
  const { getProject, updateProject } = useDemo()

  const [repoUrl, setRepoUrl] = useState('')
  const [commitRef, setCommitRef] = useState('')
  const [liveUrl, setLiveUrl] = useState('')
  const [submitErrors, setSubmitErrors] = useState<SubmitErrors>({})
  const [interviewError, setInterviewError] = useState<string | null>(null)
  const repoInputRef = useRef<HTMLInputElement>(null)
  const commitInputRef = useRef<HTMLInputElement>(null)

  if (!project) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <EmptyState
            title="Không tìm thấy project"
            description={`Project “${projectId}” không có trong danh sách cổng demo.`}
            label="Dữ liệu demo"
            titleAs="h1"
            actions={
              <>
                <Link className="btn btn-primary" to="/projects">
                  Về Projects
                </Link>
                <Link className="btn btn-secondary" to="/">
                  Về Today
                </Link>
              </>
            }
          />
        </div>
      </section>
    )
  }

  const progress = getProject(project.id)
  const status = deriveProjectStatus(
    project,
    Boolean(progress.submission),
    progress.interviewOutcome,
  )
  const passed = progress.interviewOutcome === 'passed'
  const submission = progress.submission
  const projectKey = project.id
  const interviewQuestions = project.interview

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: SubmitErrors = {}
    if (!isHttpUrl(repoUrl)) {
      errors.repoUrl = 'Nhập URL repo bắt đầu bằng http:// hoặc https://, ví dụ https://github.com/ban/cli-expense-tracker.'
    }
    if (!commitRef.trim()) {
      errors.commitRef = 'Nhập tên nhánh hoặc mã commit bạn muốn chấm.'
    }
    if (liveUrl.trim() && !isHttpUrl(liveUrl)) {
      errors.liveUrl = 'Link bản chạy phải là URL http(s) hợp lệ, hoặc để trống.'
    }
    setSubmitErrors(errors)
    if (errors.repoUrl) {
      repoInputRef.current?.focus()
      return
    }
    if (errors.commitRef) {
      commitInputRef.current?.focus()
      return
    }
    if (errors.liveUrl) return
    updateProject(projectKey, {
      submission: {
        repoUrl: repoUrl.trim(),
        commitRef: commitRef.trim(),
        liveUrl: liveUrl.trim(),
        submittedAt: new Date().toISOString(),
      },
      interviewOutcome: 'none',
      interviewCheckedAt: null,
    })
  }

  function handleAnswer(questionId: string, value: string) {
    updateProject(projectKey, {
      answers: { ...progress.answers, [questionId]: value },
    })
  }

  function handleInterviewCheck() {
    const missing = interviewQuestions.filter(
      (question) =>
        (progress.answers[question.id] ?? '').trim().length < MIN_INTERVIEW_ANSWER,
    )
    if (missing.length > 0) {
      const labels = missing.map((question) => question.id.replace('q', '')).join(', ')
      setInterviewError(
        `Trả lời cụ thể hơn ở câu ${labels} (mỗi câu ít nhất ${MIN_INTERVIEW_ANSWER} ký tự): chỉ rõ file/hàm hoặc ví dụ trong repo.`,
      )
      updateProject(projectKey, {
        interviewOutcome: 'needs_work',
        interviewCheckedAt: new Date().toISOString(),
      })
      document.getElementById(`interview-${missing[0].id}`)?.focus()
      return
    }
    setInterviewError(null)
    updateProject(projectKey, {
      interviewOutcome: 'passed',
      interviewCheckedAt: new Date().toISOString(),
    })
  }

  return (
    <>
      <section className="band band-ochre projects-head" aria-labelledby="project-title">
        <div className="shell">
          <p className="kicker kicker-on-ochre kicker-row">
            <span>
              <Link to="/projects" className="breadcrumb-link">
                ← Projects
              </Link>{' '}
              · {project.moduleLabel}
            </span>
            <DemoChip className="demo-chip-on-ochre" />
          </p>
          <h1 id="project-title" className="page-title">
            {project.title}
          </h1>
          <p className="page-description page-description-on-ochre">{project.summary}</p>
          <div className="project-head-status">
            <span className="project-chip project-chip-on-ochre" data-status={status}>
              <span className="status-glyph" aria-hidden="true" />
              {PROJECT_STATUS_LABELS[status]}
            </span>
            {submission ? (
              <span className="meta-text meta-text-on-ochre">
                Đã nộp {formatDate(submission.submittedAt)}
              </span>
            ) : (
              <span className="meta-text meta-text-on-ochre">{project.openCondition}</span>
            )}
          </div>
        </div>
      </section>

      {project.openState === 'locked' ? (
        <section className="band band-paper project-body" aria-labelledby="locked-title">
          <div className="shell project-locked">
            <p className="kicker">Cổng chưa mở</p>
            <h2 id="locked-title" className="section-title">
              Điều kiện mở cổng
            </h2>
            <p className="body-text">{project.openCondition}</p>
            <p className="body-text">{project.summary}</p>
            <p className="meta-text">
              Cổng này chưa có form nộp bài trong bản demo; mở khoá khi cổng trước đạt vấn đáp.
            </p>
            <div className="action-row">
              <Link className="btn btn-secondary" to="/projects">
                Về danh sách Projects
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="band band-paper project-body" aria-labelledby="brief-title">
            <div className="shell project-brief-grid">
              <div>
                <p className="kicker">Đề bài</p>
                <h2 id="brief-title" className="section-title">
                  Mục tiêu &amp; yêu cầu
                </h2>
                <p className="body-text">{project.goal}</p>

                <h3 className="subhead">Yêu cầu</h3>
                <ul className="bullet-list">
                  {project.requirements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="kicker">Ràng buộc &amp; đánh giá</p>
                <h2 className="section-title">Trade-off &amp; tiêu chí</h2>
                <h3 className="subhead">Ràng buộc</h3>
                <ul className="bullet-list">
                  {project.constraints.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                <h3 className="subhead">Tiêu chí đánh giá</h3>
                <ol className="rubric-list">
                  {project.rubric.map((item) => (
                    <li key={item.name} className="rubric-row">
                      <span className="rubric-name">{item.name}</span>
                      <span className="rubric-detail">{item.detail}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          <section className="band band-paper-deep project-body" id="nop-bai" aria-label="Nộp bài và vấn đáp">
            <div className="shell project-submit-grid">
              <div>
                <div className="section-head section-head-compact">
                  <div>
                    <p className="kicker">Bước 1 · nộp sản phẩm</p>
                    <h2 className="section-title">Nộp bài</h2>
                  </div>
                  <DemoChip />
                </div>

                {!submission ? (
                  <form className="form-stack" onSubmit={handleSubmit} noValidate>
                    <div className="field">
                      <label htmlFor="repo-url" className="field-label">
                        Repo URL
                      </label>
                      <input
                        id="repo-url"
                        ref={repoInputRef}
                        type="url"
                        className="input"
                        value={repoUrl}
                        onChange={(event) => setRepoUrl(event.target.value)}
                        placeholder="https://github.com/ban/cli-expense-tracker"
                        aria-invalid={submitErrors.repoUrl ? true : undefined}
                        aria-describedby={submitErrors.repoUrl ? 'repo-url-error' : undefined}
                      />
                      {submitErrors.repoUrl ? (
                        <p id="repo-url-error" className="field-error" role="alert">
                          {submitErrors.repoUrl}
                        </p>
                      ) : null}
                    </div>

                    <div className="field">
                      <label htmlFor="commit-ref" className="field-label">
                        Nhánh hoặc commit
                      </label>
                      <input
                        id="commit-ref"
                        ref={commitInputRef}
                        type="text"
                        className="input input-mono"
                        value={commitRef}
                        onChange={(event) => setCommitRef(event.target.value)}
                        placeholder="main · hoặc mã commit"
                        aria-invalid={submitErrors.commitRef ? true : undefined}
                        aria-describedby={submitErrors.commitRef ? 'commit-ref-error' : undefined}
                      />
                      {submitErrors.commitRef ? (
                        <p id="commit-ref-error" className="field-error" role="alert">
                          {submitErrors.commitRef}
                        </p>
                      ) : null}
                    </div>

                    <div className="field">
                      <label htmlFor="live-url" className="field-label">
                        Link bản chạy (không bắt buộc)
                      </label>
                      <input
                        id="live-url"
                        type="url"
                        className="input"
                        value={liveUrl}
                        onChange={(event) => setLiveUrl(event.target.value)}
                        placeholder="https://…"
                        aria-invalid={submitErrors.liveUrl ? true : undefined}
                        aria-describedby={submitErrors.liveUrl ? 'live-url-error' : 'submit-help'}
                      />
                      {submitErrors.liveUrl ? (
                        <p id="live-url-error" className="field-error" role="alert">
                          {submitErrors.liveUrl}
                        </p>
                      ) : null}
                    </div>

                    <p id="submit-help" className="field-help">
                      Bản demo chỉ lưu thông tin nộp vào localStorage trên máy này, không gửi lên
                      server và không gọi GitHub.
                    </p>
                    <div className="action-row">
                      <Button type="submit">Nộp bài (demo)</Button>
                    </div>
                  </form>
                ) : (
                  <div className="submission-box">
                    <dl className="fact-list">
                      <div>
                        <dt>Repo</dt>
                        <dd>
                          <a
                            href={submission.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-link"
                          >
                            {submission.repoUrl}
                            <span className="sr-only"> (mở tab mới)</span>
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt>Nhánh / commit</dt>
                        <dd className="mono-value">{submission.commitRef}</dd>
                      </div>
                      <div>
                        <dt>Bản chạy</dt>
                        <dd>
                          {submission.liveUrl ? (
                            <a
                              href={submission.liveUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-link"
                            >
                              {submission.liveUrl}
                              <span className="sr-only"> (mở tab mới)</span>
                            </a>
                          ) : (
                            'Không cung cấp'
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Nộp lúc</dt>
                        <dd>{formatDate(submission.submittedAt)}</dd>
                      </div>
                    </dl>

                    <h3 className="subhead">AI review sản phẩm (mẫu demo)</h3>
                    <p className="meta-text">
                      Chưa có AI đọc repo trong bản demo. Ba ghi chú dưới đây là nội dung mẫu để
                      minh hoạ báo cáo theo rubric.
                    </p>
                    <ul className="bullet-list">
                      {project.reviewDemo.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <div className="section-head section-head-compact">
                  <div>
                    <p className="kicker">Bước 2 · bắt buộc để tính đạt</p>
                    <h2 className="section-title">
                      <span className="hl">Vấn đáp</span>
                    </h2>
                  </div>
                  <DemoChip />
                </div>

                {!submission ? (
                  <div className="locked-note">
                    <p className="body-text">
                      Vấn đáp mở sau khi bạn nộp repo. Câu hỏi được sinh từ chính code và bài
                      làm của bạn; project chỉ tính đạt sau khi vấn đáp đạt.
                    </p>
                    <p className="meta-text">Trạng thái hiện tại: {PROJECT_STATUS_LABELS[status]}.</p>
                  </div>
                ) : (
                  <>
                    <p className="body-text">
                      Trả lời 3 câu dưới đây, chỉ rõ file/hàm hoặc ví dụ trong repo. Bạn có thể
                      rời trang và quay lại sau: trạng thái được lưu là “Chờ vấn đáp”.
                    </p>

                    {progress.interviewOutcome === 'passed' ? (
                      <div className="feedback is-correct" role="status">
                        <p className="feedback-title">Đạt vấn đáp (demo).</p>
                        <p>
                          Cổng “{project.title}” được tính đạt. Bằng chứng bậc 2 — Tái tạo được
                          ghi cho 2 unit liên quan (py-modules, py-files-json) trong lớp demo.
                        </p>
                        <div className="commit-level">
                          <EvidenceRuler level={2} target={2} size="md" showText />
                        </div>
                      </div>
                    ) : progress.interviewOutcome === 'needs_work' ? (
                      <div className="feedback is-wrong" role="status">
                        <p className="feedback-title">Cần bổ sung (demo).</p>
                        <p>
                          Câu trả lời chưa đủ cụ thể. Bổ sung chỗ còn thiếu rồi chốt lại vấn đáp.
                        </p>
                      </div>
                    ) : (
                      <p className="tag">Chờ vấn đáp</p>
                    )}

                    <ol className="interview-list">
                      {project.interview.map((question, index) => (
                        <li key={question.id} className="interview-item">
                          <label
                            htmlFor={`interview-${question.id}`}
                            className="interview-label"
                          >
                            <span className="mono-index" aria-hidden="true">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span>{question.question}</span>
                          </label>
                          <p className="interview-hint">{question.hint}</p>
                          <textarea
                            id={`interview-${question.id}`}
                            className="textarea"
                            rows={3}
                            value={progress.answers[question.id] ?? ''}
                            disabled={passed}
                            onChange={(event) => handleAnswer(question.id, event.target.value)}
                            aria-describedby={`interview-hint-${question.id}`}
                          />
                          <p id={`interview-hint-${question.id}`} className="sr-only">
                            {question.hint}
                          </p>
                        </li>
                      ))}
                    </ol>

                    {interviewError ? (
                      <p className="field-error" role="alert">
                        {interviewError}
                      </p>
                    ) : null}

                    {!passed ? (
                      <div className="action-row">
                        <Button onClick={handleInterviewCheck}>Chốt vấn đáp (demo)</Button>
                        <span className="meta-text">
                          Chấm demo phía client: đủ nội dung thì đạt, không gọi AI.
                        </span>
                      </div>
                    ) : (
                      <p className="meta-text">
                        Đã chốt lúc {formatDate(progress.interviewCheckedAt)} · lưu trên máy này.
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  )
}
