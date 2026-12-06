import { useState, useEffect } from "react";
import { supabase } from "../../supabaseClient";

const getProjectImages = (image) => {
  if (!image) return [];
  try {
    const parsed = JSON.parse(image);
    if (Array.isArray(parsed)) return parsed.filter((url) => typeof url === "string");
  } catch {
    // Older projects store a single URL instead of a JSON array.
  }
  return [image];
};

const getStoragePath = (imageUrl) => {
  const marker = "/projects/";
  const markerIndex = imageUrl.indexOf(marker);
  if (markerIndex === -1) return null;
  return decodeURIComponent(imageUrl.slice(markerIndex + marker.length).split("?")[0]);
};

function ProjectsAdmin() {
  const [title, setTitle] = useState("");
  const [images, setImages] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("post")
      .select("id, tittle, image")
      .order("id", { ascending: false });
    if (!error) setProjects(data || []);
    setLoading(false);
  };

  const submitProject = async () => {
    if (!title.trim() || images.length === 0) {
      alert("Please enter a project title and select at least one image.");
      return;
    }

    const uploadedPaths = [];
    setSubmitting(true);
    try {
      const imageUrls = [];
      for (const [index, image] of images.entries()) {
        const fileName = `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}-${image.name}`;
        const { error: uploadError } = await supabase.storage
          .from("projects")
          .upload(fileName, image);
        if (uploadError) throw uploadError;
        uploadedPaths.push(fileName);

        const { data: { publicUrl } } = supabase.storage
          .from("projects")
          .getPublicUrl(fileName);
        imageUrls.push(publicUrl);
      }

      const { error: insertError } = await supabase
        .from("post")
        .insert({ tittle: title.trim(), image: JSON.stringify(imageUrls) });
      if (insertError) throw insertError;
    } catch (error) {
      console.error("Upload error:", error);
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from("projects")
          .remove(uploadedPaths);
        if (cleanupError) console.error("Failed to clean up project images:", cleanupError);
      }
      alert(`Upload failed: ${error.message || "Please try again."}`);
      return;
    } finally {
      setSubmitting(false);
    }

    alert("Project added successfully");
    setTitle("");
    setImages([]);
    setFileInputKey((key) => key + 1);
    await fetchProjects();
  };

  const deleteProject = async (id, image) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;

    const { error } = await supabase.from("post").delete().eq("id", id);
    if (!error) {
      setProjects(projects.filter((p) => p.id !== id));
      const storagePaths = getProjectImages(image)
        .map(getStoragePath)
        .filter(Boolean);
      if (storagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("projects")
          .remove(storagePaths);
        if (storageError) {
          console.error("Project deleted, but image cleanup failed:", storageError);
          alert("Project deleted, but some images could not be removed from storage.");
          return;
        }
      }
      alert("Project deleted");
    } else {
      alert("Delete failed");
    }
  };

  return (
    <div>
      <h2>Add Upcoming Project</h2>
      <input
        type="text"
        placeholder="Project Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <br /><br />
      <input
        type="file"
        key={fileInputKey}
        accept="image/*"
        multiple
        onChange={(e) => setImages(Array.from(e.target.files || []))}
      />
      {images.length > 0 && <p>{images.length} image(s) selected</p>}
      <br /><br />
      <button onClick={submitProject} disabled={submitting}>
        {submitting ? "Uploading..." : "Add Project"}
      </button>

      <h3 style={{ marginTop: 40 }}>Existing Projects</h3>
      {loading ? <p>Loading...</p> : null}
      <ul>
        {projects.map((project) => (
          <li key={project.id} style={{ marginBottom: 16 }}>
            {getProjectImages(project.image).map((imageUrl, index) => (
              <img
                key={`${project.id}-${index}`}
                src={imageUrl}
                alt={`${project.tittle} ${index + 1}`}
                width={120}
                style={{ borderRadius: 8, marginRight: 12 }}
              />
            ))}
            <b>{project.tittle}</b>
            <button style={{ marginLeft: 16 }} onClick={() => deleteProject(project.id, project.image)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ProjectsAdmin;