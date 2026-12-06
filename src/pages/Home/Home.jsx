import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useTranslation } from 'react-i18next'
import "./Home.css"

import banner from "../../assets/banner.jpg"
import museum1 from "../../assets/museum1.jpg"
import owner from "../../assets/owner.jpg"
import TeamMembers from "../About/TeamMembers"

import { supabase } from "../../supabaseClient"

const getProjectImages = (image) => {
  if (!image) return []
  try {
    const parsed = JSON.parse(image)
    if (Array.isArray(parsed)) return parsed.filter((url) => typeof url === "string")
  } catch {
    // Older projects store a single URL instead of a JSON array.
  }
  return [image]
}


function Home() {
  const { t } = useTranslation()
  const [latestUpdate, setLatestUpdate] = useState("Loading latest update...")
  const [projects, setProjects] = useState([])
  const [pressItems, setPressItems] = useState([])
  const [projectIndex, setProjectIndex] = useState(0)
  const [projectImageIndex, setProjectImageIndex] = useState(0)
  const [pressIndex, setPressIndex] = useState(0)
  const [pressLoading, setPressLoading] = useState(true)
  const [isMobileView, setIsMobileView] = useState(() => typeof window !== "undefined" ? window.innerWidth <= 900 : false)
  const [isAboutExpanded, setIsAboutExpanded] = useState(false)
  const [selectedPoster, setSelectedPoster] = useState(null)

  useEffect(() => {
    const fetchLatestUpdate = async () => {
      const { data, error } = await supabase
        .from("homepage_header")
        .select("header_line")
        .order("updated_at", { ascending: false })
        .limit(1)
      if (error) { setLatestUpdate("Unable to load updates"); return }
      if (data && data.length > 0 && data[0].header_line) {
        setLatestUpdate(data[0].header_line)
      } else {
        setLatestUpdate("No updates available")
      }
    }

    const fetchProjects = async () => {
      const { data, error } = await supabase
        .from("post")
        .select("id, tittle, image")
        .order("id", { ascending: false })
      if (!error) {
        setProjects((data || []).map((p) => ({
          ...p,
          title: p.tittle,
          imageUrls: getProjectImages(p.image),
        })))
      }
    }

    const fetchLatestPressImage = async () => {
      const { data, error } = await supabase.storage.from("press").list()
      const { data: linkRows, error: linkError } = await supabase
        .from("press_coverage")
        .select("file_name, url")
      if (linkError) {
        console.error("Press link fetch error:", linkError)
      }
      if (!error && data?.length > 0) {
        const sorted = [...data].sort((a, b) =>
          new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at)
        )
        const linkMap = new Map((linkRows || []).map((row) => [row.file_name, row.url]))
        setPressItems(sorted.map((file) => {
          const { data: urlData } = supabase.storage.from("press").getPublicUrl(file.name)
          return {
            name: file.name,
            imageUrl: urlData.publicUrl,
            linkUrl: linkMap.get(file.name) || null,
          }
        }))
      } else {
        setPressItems([])
      }
      setPressLoading(false)
    }

    fetchLatestUpdate()
    fetchProjects()
    fetchLatestPressImage()
  }, [])

  useEffect(() => {
    if (projects.length <= 1 || selectedPoster) return undefined
    const timer = window.setInterval(() => {
      setProjectIndex((current) => (current + 1) % projects.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [projects.length, selectedPoster])

  useEffect(() => {
    if (pressItems.length <= 1 || selectedPoster) return undefined
    const timer = window.setInterval(() => {
      setPressIndex((current) => (current + 1) % pressItems.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [pressItems.length, selectedPoster])

  const activeProject = projects[projectIndex] || null
  const activePress = pressItems[pressIndex] || null
  const activeProjectImages = activeProject?.imageUrls || []
  const activeProjectImage = activeProjectImages[projectImageIndex % (activeProjectImages.length || 1)]

  useEffect(() => {
    setProjectImageIndex(0)
  }, [activeProject?.id])

  const changeProject = (direction) => {
    if (!projects.length) return
    setProjectIndex((current) => (current + direction + projects.length) % projects.length)
  }

  const changePress = (direction) => {
    if (!pressItems.length) return
    setPressIndex((current) => (current + direction + pressItems.length) % pressItems.length)
  }

  const aboutText = t("about.content") || ""

  useEffect(() => {
    const handleResize = () => setIsMobileView(window.innerWidth <= 900)
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  useEffect(() => {
    if (!selectedPoster) return undefined

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedPoster(null)
    }

    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [selectedPoster])

  return (
    <div className="home">

      {/* HERO */}
      <section className="hero">
        <div className="hero-overlay" />
        <img src={banner} alt="Vedha Pudami Foundation" />
        <div className="hero-content">
          <p className="hero-eyebrow">{t('hero.eyebrow')}</p>
          <h1 className="hero-title">Vedha Pudami<br /><span>Foundation</span></h1>
          <p className="hero-subtitle">{t('hero.subtitle')}</p>
          <div className="hero-divider" />
        </div>
      </section>

      {/* UPDATE BAR */}
      <section className="updates">
        <div className="update-inner">
          <span className="update-label">Latest Update</span>
          <div className="update-ticker">
            <span>{latestUpdate}</span>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="about-section">
        <div className="about-bg" style={{ backgroundImage: `url(${museum1})` }} />
        <div className="about-veil" />
        <div className="about-content">
          <p className="section-eyebrow">{t('about.eyebrow')}</p>
          <h2>{t('about.title')}</h2>
          <div className="about-rule" />
          <p className={`about-text ${isMobileView ? "about-text-collapsible" : ""}`}>
            {isMobileView && !isAboutExpanded ? `${aboutText.slice(0, 220)}...` : aboutText}
          </p>
          {isMobileView && aboutText.length > 220 && (
            <button className="about-read-more" onClick={() => setIsAboutExpanded((prev) => !prev)}>
              {isAboutExpanded ? "Read Less" : "Read More"}
            </button>
          )}
        </div>
      </section>

      {/* CHAIRMAN */}
      <section className="chairman-section">
        <div className="chairman-image-wrap">
          <div className="chairman-img-frame">
            <img src={owner} alt="Chairman" />
          </div>
          <div className="chairman-badge">Founder &amp; Chairman</div>
        </div>
        <div className="chairman-content">
          <p className="section-eyebrow">{t('chairman.eyebrow')}</p>
          <h2>Thella Satheesh Patel</h2>
          <div className="chairman-rule" />
          <p>
            {t('chairman.content')}
          </p>
        </div>
      </section>

      <TeamMembers showTeamSection={false} showPillars />

      {/* PROJECTS + PRESS */}
      <section className="media-section">
        <div className="media-col">
          <p className="section-eyebrow">{t('projects.eyebrow')}</p>
          <h2 className="media-heading">{t('projects.title')}</h2>
          <div className="media-rule" />
          <div className="project-grid">
            {activeProject ? (
              <div className="project-card media-carousel-card" key={activeProject.id}>
                <span className="corner-tr" />
                <span className="corner-bl" />
                <div className="project-img-wrap">
                  <button
                    type="button"
                    className="poster-image-button"
                    onClick={() => setSelectedPoster({ imageUrl: activeProjectImage, alt: activeProject.title })}
                    aria-label={`Enlarge ${activeProject.title} poster`}
                  >
                    <img
                      src={activeProjectImage}
                      alt={activeProject.title}
                      onError={e => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/480x360?text=No+Image' }}
                    />
                  </button>
                </div>
                <p className="project-title">{activeProject.title}</p>
              </div>
            ) : <p className="empty-msg">No upcoming projects</p>}
          </div>
          {activeProjectImages.length > 1 && (
            <div className="media-carousel-controls">
              <button
                type="button"
                onClick={() => setProjectImageIndex((index) => (index - 1 + activeProjectImages.length) % activeProjectImages.length)}
                aria-label="Previous project image"
              >&#8592;</button>
              <span>{projectImageIndex + 1} / {activeProjectImages.length}</span>
              <button
                type="button"
                onClick={() => setProjectImageIndex((index) => (index + 1) % activeProjectImages.length)}
                aria-label="Next project image"
              >&#8594;</button>
            </div>
          )}
          {projects.length > 1 && (
            <div className="media-carousel-controls">
              <button type="button" onClick={() => changeProject(-1)} aria-label="Previous project">&#8592;</button>
              <div className="media-carousel-dots">
                {projects.map((project, index) => (
                  <button
                    type="button"
                    key={project.id}
                    className={index === projectIndex ? "active" : ""}
                    onClick={() => setProjectIndex(index)}
                    aria-label={`Show project ${index + 1}`}
                  />
                ))}
              </div>
              <button type="button" onClick={() => changeProject(1)} aria-label="Next project">&#8594;</button>
            </div>
          )}
        </div>

        <div className="media-divider" />

        <div className="media-col">
          <p className="section-eyebrow">{t('press.eyebrow')}</p>
          <h2 className="media-heading">{t('press.title')}</h2>
          <div className="media-rule" />
          <div className="press-grid">
            {pressLoading ? (
              <p className="empty-msg">Loading press coverage...</p>
            ) : activePress ? (
              <div className="press-img-wrap media-carousel-card" key={activePress.name}>
                <span className="press-corner tl" />
                <span className="press-corner tr" />
                <span className="press-corner bl" />
                <span className="press-corner br" />
                <button
                  type="button"
                  className="poster-image-button"
                  onClick={() => setSelectedPoster({
                    imageUrl: activePress.imageUrl,
                    alt: "Research and initiatives poster",
                    linkUrl: activePress.linkUrl,
                  })}
                  aria-label="Enlarge research and initiatives poster"
                >
                  <img
                    src={activePress.imageUrl}
                    alt="Research and initiatives poster"
                    onError={e => { e.target.onerror = null; e.target.src = 'https://via.placeholder.com/360x360?text=No+Image' }}
                  />
                </button>
              </div>
            ) : (
              <p className="empty-msg">No press coverage available</p>
            )}
          </div>
          {pressItems.length > 1 && (
            <div className="media-carousel-controls">
              <button type="button" onClick={() => changePress(-1)} aria-label="Previous press coverage">&#8592;</button>
              <div className="media-carousel-dots">
                {pressItems.map((item, index) => (
                  <button
                    type="button"
                    key={item.name}
                    className={index === pressIndex ? "active" : ""}
                    onClick={() => setPressIndex(index)}
                    aria-label={`Show press coverage ${index + 1}`}
                  />
                ))}
              </div>
              <button type="button" onClick={() => changePress(1)} aria-label="Next press coverage">&#8594;</button>
            </div>
          )}
          <div className="press-cta">
            <Link to="/press">
              <button className="cta-btn">View All Coverage <span>-&gt;</span></button>
            </Link>
          </div>
        </div>
      </section>

      {selectedPoster && (
        <div
          className="poster-lightbox"
          role="presentation"
          onClick={() => setSelectedPoster(null)}
        >
          <div
            className="poster-lightbox-content"
            role="dialog"
            aria-modal="true"
            aria-label={selectedPoster.alt}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="poster-lightbox-close"
              onClick={() => setSelectedPoster(null)}
              aria-label="Close enlarged image"
              autoFocus
            >
              &times;
            </button>
            <img src={selectedPoster.imageUrl} alt={selectedPoster.alt} />
            {selectedPoster.linkUrl && (
              <a
                className="poster-lightbox-link"
                href={selectedPoster.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open related article
              </a>
            )}
          </div>
        </div>
      )}

    </div>
  )
}

export default Home