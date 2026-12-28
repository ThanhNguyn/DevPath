import { Link } from 'react-router-dom'
import { DemoChip } from '../components/DemoChip'
import { DEMO_PROJECTS, PROJECT_STATUS_LABELS, deriveProjectStatus } from '../demo/projects'
import { useDemo } from '../demo/context'
import { formatUnitIndex } from '../lib/capabilityGraph'

export function ProjectsPage() {
  const { state } = useDemo()

  return (
    <>
      <section className="band band-ochre projects-head" aria-labelledby="projects-title">
        <div className="shell">
          <div className="today-topline">
            <p className="kicker kicker-on-ochre">Projects · cổng theo module</p>
            <DemoChip className="demo-chip-on-ochre" />
          </div>
          <h1 id="projects-title" className="page-title">
            Cổng project
          </h1>
          <p className="page-description page-description-on-ochre">
            Mỗi cổng là một project thật ở cuối module: chấm chất lượng sản phẩm và vấn đáp.
            Project chỉ tính đạt sau vấn đáp.
          </p>
        </div>
      </section>

      <section className="band band-paper projects-body" aria-labelledby="project-list-title">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="kicker">Danh sách cổng · {DEMO_PROJECTS.length} project</p>
              <h2 id="project-list-title" className="section-title">
                Theo thứ tự module
              </h2>
            </div>
            <p className="count-line">
              Trạng thái lưu trên máy này (demo); backend chưa có API project.
            </p>
          </div>

          <ol className="project-ledger">
            {DEMO_PROJECTS.map((project, index) => {
              const progress = state.projects[project.id]
              const status = deriveProjectStatus(
                project,
                Boolean(progress?.submission),
                progress?.interviewOutcome ?? 'none',
              )
              return (
                <li key={project.id} className="project-row" data-status={status}>
                  <span className="mono-index" aria-hidden="true">
                    {formatUnitIndex(index + 1)}
                  </span>
                  <div className="ledger-main">
                    <Link to={`/projects/${project.id}`} className="unit-link">
                      {project.title}
                    </Link>
                    <p className="ledger-summary">{project.summary}</p>
                    <p className="project-condition">{project.openCondition}</p>
                  </div>
                  <div className="ledger-status">
                    <span className="project-chip" data-status={status}>
                      <span className="status-glyph" aria-hidden="true" />
                      {PROJECT_STATUS_LABELS[status]}
                    </span>
                  </div>
                  <span className="mono-value project-module">{project.moduleLabel}</span>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
    </>
  )
}
