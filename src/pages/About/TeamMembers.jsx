import { useEffect, useState } from "react"
import "../Home/Home.css"
import { supabase } from "../../supabaseClient"
import gurramThirupathiReddy from "../../assets/gurram-thirupathi-reddy.png"
import kumbamSrinivasReddy from "../../assets/kumbam-srinivas-reddy.png"

const foundationPillars = [
  {
    name: "Gurram Thirupathi Reddy",
    role: "Vice Chairman",
    image: gurramThirupathiReddy,
  },
  {
    name: "Kumbam Srinivas Reddy",
    role: "General Secretary",
    image: kumbamSrinivasReddy,
  },
]

function TeamMembers({ showTeamSection = true, showPillars = false }) {
  const [teamMembers, setTeamMembers] = useState([])
  const [activeTeamIndex, setActiveTeamIndex] = useState(0)

  useEffect(() => {
    if (!showTeamSection) return undefined

    const fetchTeamMembers = async () => {
      const { data, error } = await supabase
        .from("team")
        .select("*")
        .order("created_at", { ascending: false })

      if (!error) setTeamMembers(data || [])
    }

    fetchTeamMembers()
  }, [showTeamSection])

  useEffect(() => {
    if (!showTeamSection) return undefined

    const handleKey = (event) => {
      if (!teamMembers.length) return
      if (event.key === "ArrowLeft") changeTeamMember(-1)
      if (event.key === "ArrowRight") changeTeamMember(1)
    }

    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [teamMembers.length, activeTeamIndex, showTeamSection])

  const changeTeamMember = (direction) => {
    setActiveTeamIndex((previous) =>
      (previous + direction + teamMembers.length) % teamMembers.length
    )
  }

  const activeMember = teamMembers[activeTeamIndex] || null
  const prevMember = teamMembers[(activeTeamIndex - 1 + teamMembers.length) % teamMembers.length] || null
  const peekMember = teamMembers[(activeTeamIndex + 1) % teamMembers.length] || null

  return (
    <>
      {showPillars && (
        <section className="pillars-section">
          <div className="pillars-content">
            <p className="section-eyebrow center">Our Leadership</p>
            <h1 className="section-heading center">Pillars of the Foundation</h1>
            <div className="pillars-rule" />
            <div className="pillars-grid">
              {foundationPillars.map((pillar) => (
                <article className="pillar-card" key={pillar.name}>
                  <div className="pillar-image-wrap">
                    <img src={pillar.image} alt={pillar.name} />
                  </div>
                  <div className="pillar-info">
                    <h2>{pillar.name}</h2>
                    <p>{pillar.role}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {showTeamSection && (
        <section className="leaders-team-section team-members-page">
          <div className="lt-col lt-team">
            <p className="section-eyebrow center">The People Behind the Work</p>
            <h1 className="section-heading center" style={{ color: "var(--white)" }}>Team Members</h1>
            <div className="lt-rule" />

            {teamMembers.length > 0 ? (
              <div className="team-carousel-outer">
                <div className="team-carousel-wrap">
                  <div className="team-carousel-stage">
                    {activeMember && (
                      <>
                        {prevMember && (
                          <div className="team-card team-card-peek prev" aria-hidden="true">
                            <div className="team-img-wrap">
                              <img src={prevMember.image} alt={prevMember.name} />
                            </div>
                            <div className="team-info">
                              <h3>{prevMember.name}</h3>
                              <p>{prevMember.role}</p>
                            </div>
                          </div>
                        )}

                        <div className="team-card team-card-active" key={activeMember.id}>
                          <div className="team-img-wrap">
                            <img
                              src={activeMember.image}
                              alt={activeMember.name}
                              onError={(event) => {
                                event.target.onerror = null
                                event.target.src = "https://via.placeholder.com/220x260?text=No+Image"
                              }}
                            />
                          </div>
                          <div className="team-info">
                            <h3>{activeMember.name}</h3>
                            <p>{activeMember.role}</p>
                          </div>
                        </div>

                        {peekMember && (
                          <div className="team-card team-card-peek next" aria-hidden="true">
                            <div className="team-img-wrap">
                              <img src={peekMember.image} alt={peekMember.name} />
                            </div>
                            <div className="team-info">
                              <h3>{peekMember.name}</h3>
                              <p>{peekMember.role}</p>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="team-carousel-controls">
                    <button
                      className="team-carousel-btn btn-prev"
                      onClick={() => changeTeamMember(-1)}
                      aria-label="Previous team member"
                    >
                      &#8592;
                    </button>
                    <button
                      className="team-carousel-btn btn-next"
                      onClick={() => changeTeamMember(1)}
                      aria-label="Next team member"
                    >
                      &#8594;
                    </button>
                  </div>
                </div>

                <div className="team-carousel-dots">
                  {teamMembers.map((member, index) => (
                    <button
                      key={member.id}
                      className={`team-dot ${index === activeTeamIndex ? "active" : ""}`}
                      onClick={() => setActiveTeamIndex(index)}
                      aria-label={`Go to ${member.name}`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <p className="empty-msg center">No team members available</p>
            )}
          </div>
        </section>
      )}
    </>
  )
}

export default TeamMembers
