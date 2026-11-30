"use client";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { ShowForm, ShowType } from "./ShowForm";
import { backend_url } from "@/config";
import CampaignToggle from "../campaignmail/CampaignToggle";
import {
  Trash2,
  X,
  AlertCircle,
  CheckCircle,
  Upload,
  Loader2,
} from "lucide-react";

const backend = backend_url;

// ---------- Interfaces ----------
interface CastImage {
  actor: File[];
  actress: File[];
  villan: File[];
  supporting: File[];
}

interface CrewImage {
  director: File[];
  producer: File[];
  musicDirector: File[];
  cinematographer: File[];
}

interface MovieData {
  _id?: string;
  title: string;
  storyline?: string;
  premireDate?: string;
  movieType?: string | string[]; // Allow both string (old data) and string[] (new data)
  cast: {
    actor: string;
    actress: string;
    villan: string;
    supporting: string;
  };
  crew: {
    director: string;
    producer: string;
    musicDirector: string;
    cinematographer: string;
  };
  castImages?: {
    actor: string[];
    actress: string[];
    villan: string[];
    supporting: string[];
  };
  crewImages?: {
    director: string[];
    producer: string[];
    musicDirector: string[];
    cinematographer: string[];
  };
  posters: string[];
  trailer: string;
  shows: ShowType[];
  status?: "Now Showing" | "Coming Soon";
  releaseDate?: string;
}

interface AddMovieFormProps {
  backendUrl: string;
  onSaved: () => void;
  moviePosition: 1 | 2 | 3;
  movieData?: MovieData;
}

interface FormDataType {
  title: string;
  storyline: string;
  premireDate: string;
  movieType: string[]; // Changed from string to string[]
  cast: {
    actor: string;
    actress: string;
    villan: string;
    supporting: string;
  };
  crew: {
    director: string;
    producer: string;
    musicDirector: string;
    cinematographer: string;
  };
  castImages: CastImage;
  crewImages: CrewImage;
  posters: File[];
  trailer: string;
  shows: (ShowType & { isNew?: boolean })[];
  status: "Now Showing" | "Coming Soon";
  releaseDate: string;
}

// ---------- Reusable UI Components ----------
const Label: React.FC<React.PropsWithChildren<{ htmlFor?: string }>> = ({
  htmlFor,
  children,
}) => (
  <label
    htmlFor={htmlFor}
    className="block text-sm font-semibold leading-6 text-slate-900 dark:text-white"
  >
    {children}
  </label>
);

const TextInput = (
  props: React.InputHTMLAttributes<HTMLInputElement> & { dense?: boolean }
) => (
  <input
    {...props}
    autoComplete="off"
    spellCheck={false}
    className={[
      "mt-1 w-full rounded-xl border border-slate-300 bg-white/90 px-4",
      props.dense ? "py-2.5" : "py-3.5",
      "text-slate-900 placeholder-slate-400 shadow-sm",
      "focus:outline-none focus:ring-4 focus:ring-slate-900/10 focus:border-slate-400",
      "dark:bg-slate-900/60 dark:text-white dark:placeholder-slate-400 dark:border-slate-700 dark:focus:ring-white/10",
      props.className || "",
    ].join(" ")}
  />
);

const TextArea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea
    {...props}
    className={[
      "mt-1 w-full rounded-xl border border-slate-300 bg-white/90 px-4 py-3.5",
      "text-slate-900 placeholder-slate-400 shadow-sm",
      "focus:outline-none focus:ring-4 focus:ring-slate-900/10 focus:border-slate-400",
      "dark:bg-slate-900/60 dark:text-white dark:placeholder-slate-400 dark:border-slate-700 dark:focus:ring-white/10",
      props.className || "",
    ].join(" ")}
  />
);

const Section: React.FC<
  React.PropsWithChildren<{ title: string; subtitle?: string }>
> = ({ title, subtitle, children }) => (
  <section className="rounded-2xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
    <div className="mb-4">
      <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h3>
      {subtitle && (
        <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      )}
    </div>
    {children}
  </section>
);

type SimpleSingleImageUploadProps = {
  label: string;
  preview?: string | null;
  existingPreview?: string | null;
  onUpload: (file: File | null) => void;
  onRemoveExisting?: () => void;
  onRemoveNew?: () => void;
};

const SimpleSingleImageUpload: React.FC<SimpleSingleImageUploadProps> = ({
  label,
  preview,
  existingPreview,
  onUpload,
  onRemoveExisting,
  onRemoveNew,
}) => {
  const current = preview || existingPreview;

  return (
    <div>
      <Label className="mb-1 block">{label}</Label>

      {!current ? (
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onUpload(e.target.files?.[0] || null)}
          className="block w-full text-sm text-slate-600
            file:mr-3 file:rounded-lg file:border-0
            file:bg-slate-100 file:px-3 file:py-1.5
            file:text-slate-900 file:font-medium
            hover:file:bg-slate-200
            dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-white dark:hover:file:bg-slate-700"
        />
      ) : (
        <div className="mt-1 flex items-center gap-3">
          <img
            src={current}
            alt="preview"
            className="h-20 w-20 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
          />

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                if (preview && onRemoveNew) onRemoveNew();
                if (existingPreview && onRemoveExisting) onRemoveExisting();
              }}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Remove
            </button>

            <label className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
              Replace
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onUpload(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};

// Alert Component
const Alert = ({
  type,
  message,
  onClose,
}: {
  type: "success" | "error" | "warning" | "info";
  message: string;
  onClose?: () => void;
}) => {
  const bgColor = {
    success: "bg-green-50 border-green-200",
    error: "bg-red-50 border-red-200",
    warning: "bg-yellow-50 border-yellow-200",
    info: "bg-blue-50 border-blue-200",
  };

  const textColor = {
    success: "text-green-800",
    error: "text-red-800",
    warning: "text-yellow-800",
    info: "text-blue-800",
  };

  const icon = {
    success: <CheckCircle className="h-5 w-5 text-green-500" />,
    error: <AlertCircle className="h-5 w-5 text-red-500" />,
    warning: <AlertCircle className="h-5 w-5 text-yellow-500" />,
    info: <AlertCircle className="h-5 w-5 text-blue-500" />,
  };

  return (
    <div
      className={`rounded-lg border p-4 mb-4 ${bgColor[type]} ${textColor[type]}`}
    >
      <div className="flex items-start">
        {icon[type]}
        <div className="ml-3 flex-1">
          <p className="text-sm font-medium">{message}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="ml-3 inline-flex rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ---------- Main Component ----------
export const AddMovieForm: React.FC<AddMovieFormProps> = ({
  backendUrl,
  onSaved,
  moviePosition,
  movieData,
}) => {
  const isEdit = !!movieData;

  // Convert movieData.movieType to array if it's a string (for backward compatibility)
  const getMovieTypeArray = (movieType: string | string[] | undefined): string[] => {
  if (!movieType) return [];
  if (Array.isArray(movieType)) return movieType.map(m => m.trim());
  if (typeof movieType === "string") {
    return movieType
      .split(/[\/,]/) // split by "/" or "," just in case
      .map(m => m.trim())
      .filter(Boolean);
  }
  return [];
};


  const [formData, setFormData] = useState<FormDataType>({
    title: movieData?.title || "",
    storyline: movieData?.storyline || "",
    premireDate: movieData?.premireDate || "",
    movieType: getMovieTypeArray(movieData?.movieType), // Use helper function

    cast: movieData?.cast || {
      actor: "",
      actress: "",
      villan: "",
      supporting: "",
    },
    crew: movieData?.crew || {
      director: "",
      producer: "",
      musicDirector: "",
      cinematographer: "",
    },
    castImages: {
      actor: [],
      actress: [],
      villan: [],
      supporting: [],
    },
    crewImages: {
      director: [],
      producer: [],
      musicDirector: [],
      cinematographer: [],
    },
    posters: [],
    trailer: movieData?.trailer || "",
    shows:
      movieData?.shows?.map((show) => ({
        ...show,
        isNew: false,
      })) || [],
    status: movieData?.status || "Now Showing",
    releaseDate: movieData?.releaseDate || "",
  });

  const [posterPreviews, setPosterPreviews] = useState<string[]>(
    movieData?.posters || []
  );

  const [existingCastImages, setExistingCastImages] = useState({
    actor: movieData?.castImages?.actor || [],
    actress: movieData?.castImages?.actress || [],
    villan: movieData?.castImages?.villan || [],
    supporting: movieData?.castImages?.supporting || [],
  });

  const [existingCrewImages, setExistingCrewImages] = useState({
    director: movieData?.crewImages?.director || [],
    producer: movieData?.crewImages?.producer || [],
    musicDirector: movieData?.crewImages?.musicDirector || [],
    cinematographer: movieData?.crewImages?.cinematographer || [],
  });

  const [castImagePreviews, setCastImagePreviews] = useState({
    actor: [] as string[],
    actress: [] as string[],
    villan: [] as string[],
    supporting: [] as string[],
  });

  const [crewImagePreviews, setCrewImagePreviews] = useState({
    director: [] as string[],
    producer: [] as string[],
    musicDirector: [] as string[],
    cinematographer: [] as string[],
  });

  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [alert, setAlert] = useState<{
    type: "success" | "error" | "warning" | "info";
    message: string;
  } | null>(null);

const handleBasicChange = (
  e: React.ChangeEvent<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >
) => {
  const { name, value } = e.target;
  
  // Skip movieType here since it's handled by checkbox onChange
  if (name === 'movieType') return;
  
  setFormData((prev) => ({
    ...prev,
    [name as keyof FormDataType]: value as any,
  }));
};
  const handlePersonChange = (
    type: "cast" | "crew",
    role: string,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [type]: {
        ...(prev[type] as any),
        [role]: value,
      },
    }));
  };

  useEffect(() => {
    if (formData.status === "Now Showing") {
      setFormData((prev) => ({
        ...prev,
        releaseDate: "",
      }));
    }
  }, [formData.status]);

  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => setAlert(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [alert]);

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    message: string
  ) => setAlert({ type, message });

  const handlePosterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    setFormData((prev) => ({ ...prev, posters: files }));
    setPosterPreviews(files.map((f) => URL.createObjectURL(f)));
  };

  const handleCastImageUpload = (role: keyof CastImage, files: File[]) => {
    setFormData((prev) => ({
      ...prev,
      castImages: {
        ...prev.castImages,
        [role]: [...prev.castImages[role], ...files],
      },
    }));

    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setCastImagePreviews((prev) => ({
      ...prev,
      [role]: [...prev[role], ...newPreviews],
    }));
  };

  const handleCrewImageUpload = (role: keyof CrewImage, files: File[]) => {
    setFormData((prev) => ({
      ...prev,
      crewImages: {
        ...prev.crewImages,
        [role]: [...prev.crewImages[role], ...files],
      },
    }));

    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setCrewImagePreviews((prev) => ({
      ...prev,
      [role]: [...prev[role], ...newPreviews],
    }));
  };

  const removeCastImage = (
    role: keyof CastImage,
    index: number,
    type: "existing" | "new"
  ) => {
    if (type === "existing") {
      setExistingCastImages((prev) => ({
        ...prev,
        [role]: prev[role].filter((_, i) => i !== index),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        castImages: {
          ...prev.castImages,
          [role]: prev.castImages[role].filter((_, i) => i !== index),
        },
      }));

      setCastImagePreviews((prev) => ({
        ...prev,
        [role]: prev[role].filter((_, i) => i !== index),
      }));
    }
  };

  const removeCrewImage = (
    role: keyof CrewImage,
    index: number,
    type: "existing" | "new"
  ) => {
    if (type === "existing") {
      setExistingCrewImages((prev) => ({
        ...prev,
        [role]: prev[role].filter((_, i) => i !== index),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        crewImages: {
          ...prev.crewImages,
          [role]: prev.crewImages[role].filter((_, i) => i !== index),
        },
      }));

      setCrewImagePreviews((prev) => ({
        ...prev,
        [role]: prev[role].filter((_, i) => i !== index),
      }));
    }
  };

const handleShowChange = (
  index: number,
  field:
    | "date"
    | "time"
    | "prices"
    | "collectors"
    | "blockedSeats",
  subField?: "adult" | "kids" | "collectorName",
  collectorIndex?: number,
  value?: string | number[]
) => {
  setFormData((prev) => {
    const shows = [...prev.shows];
    const show = { ...shows[index] };

    // REMOVE THIS LINE - it blocks editing of existing shows
    // if (!show.isNew) return prev;

    if (field === "blockedSeats") show.blockedSeats = value as number[];
    else if (
      field === "collectors" &&
      collectorIndex !== undefined &&
      subField
    ) {
      show.collectors[collectorIndex][subField] = value as string;
    } else if (
      field === "prices" &&
      collectorIndex !== undefined &&
      subField
    ) {
      const priceKey = collectorIndex === 0 ? "online" : "videoSpeed";
      (show.prices as any)[priceKey][subField] = value as string;
    } else (show as any)[field] = value;

    shows[index] = show;
    return { ...prev, shows };
  });
};

  const addShow = () => {
    setFormData((prev) => ({
      ...prev,
      shows: [
        ...prev.shows,
        {
          date: "",
          time: "",
          prices: {
            online: { adult: "", kids: "" },
            videoSpeed: { adult: "", kids: "" },
          },
          collectors: [],
          blockedSeats: [],
          isNew: true,
        },
      ],
    }));
  };

  // ✅ NEW: Cancel last added NEW show
  const cancelLastNewShow = () => {
    setFormData((prev) => {
      const shows = [...prev.shows];
      // find last new show index
      const lastNewIndex = [...shows]
        .map((s, i) => ({ s, i }))
        .reverse()
        .find((x) => x.s.isNew)?.i;

      if (lastNewIndex === undefined) return prev; // nothing to cancel

      shows.splice(lastNewIndex, 1);
      return { ...prev, shows };
    });
  };

 const addCollector = (showIndex: number) => {
  setFormData((prev) => {
    const shows = [...prev.shows];
    // REMOVE THIS LINE ↓
    // if (!shows[showIndex].isNew) return prev;
    
    shows[showIndex].collectors.push({
      collectorName: "",
      adult: "",
      kids: "",
    });
    return { ...prev, shows };
  });
};

const removeCollector = (showIndex: number, collectorIndex: number) => {
  setFormData((prev) => {
    const shows = [...prev.shows];
    // REMOVE THIS LINE ↓
    // if (!shows[showIndex].isNew) return prev;
    
    shows[showIndex].collectors.splice(collectorIndex, 1);
    return { ...prev, shows };
  });
};

  const handleDelete = async () => {
    if (!isEdit || !movieData?._id) return;

    setDeleteLoading(true);
    try {
      const response = await axios.delete(
        `${backend}/api/${movieData._id}`
      );

      if (response.data.success) {
        showAlert("success", `Movie "${movieData.title}" deleted successfully!`);
        setTimeout(() => onSaved(), 1000);
      } else {
        showAlert("error", `Failed to delete movie: ${response.data.message}`);
      }
    } catch (err: any) {
      console.error("❌ Delete error:", err);
      showAlert(
        "error",
        `Failed to delete movie: ${
          err.response?.data?.message || err.message
        }`
      );
    } finally {
      setDeleteLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      showAlert("error", "Please enter a movie title");
      return;
    }

    if (formData.movieType.length === 0) {
      showAlert("error", "Please select at least one genre");
      return;
    }

    if (formData.status === "Coming Soon" && !formData.releaseDate) {
      showAlert("error", "Please select a release date for Coming Soon movies");
      return;
    }

    if (formData.status === "Now Showing" && formData.shows.length === 0) {
      const addShowsNow = confirm(
        "Now Showing movies should have at least one show. Add one?"
      );
      if (addShowsNow) {
        addShow();
        return;
      } else {
        showAlert("error", "Now Showing movies must have at least one show");
        return;
      }
    }

    if (!formData.trailer.trim()) {
      showAlert("error", "Please enter a trailer URL");
      return;
    }

    if (
      formData.status === "Now Showing" &&
      formData.posters.length === 0 &&
      posterPreviews.length === 0
    ) {
      showAlert("error", "Now Showing movies should have at least one poster");
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("storyline", formData.storyline.trim());
      data.append("premireDate", formData.premireDate || "");
      
      // Convert array to string with "/" separator for backend
      data.append("movieType", formData.movieType.join('/'));
      
      // ✅ Include logged-in user ID for role-based logic
      const userId = sessionStorage.getItem("id");
      if (userId) data.append("userId", userId);

      data.append("hero", formData.cast.actor.trim());
      data.append("heroine", formData.cast.actress.trim());
      data.append("villain", formData.cast.villan.trim());
      data.append("supportArtists", formData.cast.supporting.trim());

      data.append("director", formData.crew.director.trim());
      data.append("producer", formData.crew.producer.trim());
      data.append("musicDirector", formData.crew.musicDirector.trim());
      data.append("cinematographer", formData.crew.cinematographer.trim());

      data.append("trailer", formData.trailer.trim());
      data.append("moviePosition", String(moviePosition));
      data.append("status", formData.status);

      if (formData.status === "Coming Soon" && formData.releaseDate) {
        data.append("releaseDate", formData.releaseDate);
      }

     // In your handleSubmit function in AddMovieForm.tsx
if (formData.status === "Now Showing") {
  // Send ALL shows, not just new ones
  const showsToSend = formData.shows.map(show => {
    // Remove isNew property before sending
    const { isNew, ...showWithoutIsNew } = show;
    return showWithoutIsNew;
  });
  data.append("showTimings", JSON.stringify(showsToSend));
} else {
  data.append("showTimings", JSON.stringify([]));
}

      if (isEdit) {
        data.append("existingCastImages", JSON.stringify(existingCastImages));
        data.append("existingCrewImages", JSON.stringify(existingCrewImages));
      }

      formData.posters.forEach((file) => data.append("photos", file));

      Object.entries(formData.castImages).forEach(([role, files]) => {
        files.forEach((file) => data.append(`castImages[${role}]`, file));
      });

      Object.entries(formData.crewImages).forEach(([role, files]) => {
        files.forEach((file) => data.append(`crewImages[${role}]`, file));
      });

      const config = {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 30000,
        onUploadProgress: (progressEvent: any) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(percentCompleted);
          }
        },
      };

      let response;
      if (isEdit && movieData?._id) {
        response = await axios.put(
          `${backend}/api/update/${movieData._id}`,
          data,
          config
        );
      } else {
        response = await axios.post(`${backend}/api/addDetails`, data, config);
      }

      if (response.data.success) {
        showAlert(
          "success",
          isEdit
            ? "🎬 Movie updated successfully!"
            : "🎬 Movie added successfully!"
        );
        setTimeout(() => onSaved(), 1500);
      } else {
        showAlert("error", response.data.message || "Failed to save movie");
      }
    } catch (err: any) {
      console.error("❌ Save error:", err);
      showAlert(
        "error",
        err.response?.data?.message ||
          err.message ||
          "Something went wrong"
      );
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  // ---------- JSX ----------
  return (
    <>
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Confirm Delete
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Are you sure you want to delete{" "}
                <strong>"{movieData?.title}"</strong>? This action cannot be
                undone.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                disabled={deleteLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteLoading}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
              >
                {deleteLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin inline" />
                    Deleting...
                  </>
                ) : (
                  "Delete Movie"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mx-auto mb-10 max-w-5xl space-y-6 rounded-3xl border border-slate-200 bg-white/60 p-6 shadow-xl backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/60"
      >
        {alert && (
          <Alert
            type={alert.type}
            message={alert.message}
            onClose={() => setAlert(null)}
          />
        )}

        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium">Uploading files...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {isEdit ? "Edit Movie" : "Add New Movie"}
            </h2>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Fill in the movie details below.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:scale-[1.01] hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEdit ? "Saving Changes..." : "Saving Movie..."}
                </>
              ) : (
                <>
                  <Upload size={16} />
                  {isEdit ? "Save Changes" : "Save Movie"}
                </>
              )}
            </button>
          </div>
        </div>

        <CampaignToggle />

        {/* Movie Information */}
<Section title="Movie Information">
  {/* FIRST LINE: Movie Title and Status */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div>
      <Label htmlFor="title">Movie Title *</Label>
      <TextInput
        id="title"
        name="title"
        value={formData.title}
        onChange={handleBasicChange}
        placeholder="e.g., The Great Adventure"
        required
        // disabled={isEdit}
      />
    </div>

    <div>
      <Label htmlFor="status">Movie Status *</Label>
      <select
        id="status"
        name="status"
        value={formData.status}
        onChange={handleBasicChange}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white/90 px-4 py-3.5 text-slate-900 shadow-sm focus:outline-none focus:ring-4 focus:ring-slate-900/10 focus:border-slate-400 dark:bg-slate-900/60 dark:text-white dark:border-slate-700 dark:focus:ring-white/10"
        required
      >
        <option value="Now Showing">Now Showing</option>
        <option value="Coming Soon">Coming Soon</option>
      </select>
    </div>
  </div>

  {/* SECOND LINE: Premiere Date and Release Date (for Coming Soon) */}
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
    <div>
      <Label htmlFor="premireDate">Premiere Date</Label>
      <TextInput
        id="premireDate"
        type="date"
        name="premireDate"
        value={formData.premireDate}
        onChange={handleBasicChange}
      />
    </div>

    {formData.status === "Coming Soon" && (
      <div>
        <Label htmlFor="releaseDate">Expected Release Date *</Label>
        <TextInput
          id="releaseDate"
          type="date"
          name="releaseDate"
          value={formData.releaseDate}
          onChange={handleBasicChange}
          required
        />
      </div>
    )}
  </div>

  {/* THIRD LINE: Genre Section - Full Width */}
  <div className="mt-4">
    <Label htmlFor="movieType">Movie Type / Genre *</Label>
    
    {/* Show selected genres as chips */}
    {formData.movieType.length > 0 && (
      <div className="mb-2 flex flex-wrap gap-1">
        {formData.movieType.map((genre, index) => (
          <span 
            key={index} 
            className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200"
          >
            {genre}
            <button
              type="button"
              onClick={() => {
                setFormData(prev => ({
                  ...prev,
                  movieType: prev.movieType.filter((_, i) => i !== index)
                }));
              }}
              className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-200 text-blue-800 hover:bg-blue-300 dark:bg-blue-800 dark:text-blue-200 dark:hover:bg-blue-700"
            >
              ×
            </button>
          </span>
        ))}
      </div>
    )}
    
    {/* Checkbox grid */}
    <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
      {[
        { value: "Drama", label: "Drama" },
        { value: "Action", label: "Action" },
        { value: "Comedy", label: "Comedy" },
        { value: "Romance", label: "Romance" },
        { value: "Thriller", label: "Thriller" },
        { value: "Horror", label: "Horror" },
        { value: "Sci-Fi", label: "Sci-Fi" },
        { value: "Fantasy", label: "Fantasy" },
        { value: "Adventure", label: "Adventure" },
      ].map((genre) => (
        <label
          key={genre.value}
          className="flex items-center space-x-2 cursor-pointer p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <input
            type="checkbox"
            value={genre.value}
            checked={formData.movieType.includes(genre.value)}
            onChange={(e) => {
              if (e.target.checked) {
                // Add genre
                setFormData(prev => ({
                  ...prev,
                  movieType: [...prev.movieType, genre.value]
                }));
              } else {
                // Remove genre
                setFormData(prev => ({
                  ...prev,
                  movieType: prev.movieType.filter(g => g !== genre.value)
                }));
              }
            }}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-0 dark:border-slate-600"
          />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {genre.label}
          </span>
        </label>
      ))}
    </div>
    
    {/* Add custom genre input */}
    <div className="mt-3">
      <div className="flex gap-2">
        <TextInput
          type="text"
          placeholder="Add custom genre..."
          dense
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const input = e.target as HTMLInputElement;
              const value = input.value.trim();
              if (value && !formData.movieType.includes(value)) {
                setFormData(prev => ({
                  ...prev,
                  movieType: [...prev.movieType, value]
                }));
                input.value = '';
              }
            }
          }}
        />
        <button
          type="button"
          onClick={() => {
            const input = document.querySelector('input[placeholder="Add custom genre..."]') as HTMLInputElement;
            const value = input?.value.trim();
            if (value && !formData.movieType.includes(value)) {
              setFormData(prev => ({
                ...prev,
                movieType: [...prev.movieType, value]
              }));
              if (input) input.value = '';
            }
          }}
          className="rounded-xl bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
        >
          Add
        </button>
      </div>
    </div>
  </div>

  {/* FOURTH LINE: Storyline - Full width */}
  <div className="mt-4">
    <Label htmlFor="storyline">One-line Story</Label>
    <TextArea
      id="storyline"
      name="storyline"
      value={formData.storyline}
      onChange={handleBasicChange}
      placeholder="Write short story / tagline..."
      rows={3}
      maxLength={200}
    />
    <p className="mt-1 text-xs text-slate-500">
      {formData.storyline.length}/200 characters
    </p>
  </div>
</Section>

        {/* Cast */}
        <Section title="Cast" subtitle="Enter cast names and upload 1 image each">
          <div className="space-y-4">
            {(["actor", "actress", "villan", "supporting"] as const).map(
              (role) => (
                <div
                  key={role}
                  className="rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/50"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <div>
                      <Label htmlFor={`cast-${role}`}>
                        {role.charAt(0).toUpperCase() + role.slice(1)} *
                      </Label>
                      <TextInput
                        id={`cast-${role}`}
                        type="text"
                        placeholder={`Enter ${role} name`}
                        value={formData.cast[role]}
                        onChange={(e) =>
                          handlePersonChange("cast", role, e.target.value)
                        }
                      />
                    </div>

                    <SimpleSingleImageUpload
                      label="Image (1 only)"
                      preview={castImagePreviews[role]?.[0] || null}
                      existingPreview={existingCastImages[role]?.[0] || null}
                      onUpload={(file) =>
                        handleCastImageUpload(role, file ? [file] : [])
                      }
                      onRemoveExisting={() =>
                        removeCastImage(role, 0, "existing")
                      }
                      onRemoveNew={() => removeCastImage(role, 0, "new")}
                    />
                  </div>
                </div>
              )
            )}
          </div>
        </Section>

        {/* Crew */}
        <Section title="Crew" subtitle="Enter crew names and upload 1 image each">
          <div className="space-y-4">
            {(
              ["director", "producer", "musicDirector", "cinematographer"] as const
            ).map((role) => (
              <div
                key={role}
                className="rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/50"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <div>
                    <Label htmlFor={`crew-${role}`}>
                      {role === "musicDirector"
                        ? "Music Director"
                        : role.charAt(0).toUpperCase() + role.slice(1)}{" "}
                      *
                    </Label>
                    <TextInput
                      id={`crew-${role}`}
                      type="text"
                      placeholder={`Enter ${role} name`}
                      value={formData.crew[role]}
                      onChange={(e) =>
                        handlePersonChange("crew", role, e.target.value)
                      }
                    />
                  </div>

                  <SimpleSingleImageUpload
                    label="Image (1 only)"
                    preview={crewImagePreviews[role]?.[0] || null}
                    existingPreview={existingCrewImages[role]?.[0] || null}
                    onUpload={(file) =>
                      handleCrewImageUpload(role, file ? [file] : [])
                    }
                    onRemoveExisting={() =>
                      removeCrewImage(role, 0, "existing")
                    }
                    onRemoveNew={() => removeCrewImage(role, 0, "new")}
                  />
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Trailer */}
        <Section title="Trailer">
          <Label htmlFor="trailer">Trailer URL *</Label>
          <TextInput
            id="trailer"
            type="url"
            name="trailer"
            value={formData.trailer}
            onChange={handleBasicChange}
            required
          />
          {formData.trailer && (
            <div className="mt-3 aspect-video w-full rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <iframe
                src={formData.trailer.replace("watch?v=", "embed/")}
                className="w-full h-full"
                allowFullScreen
                title="Movie Trailer Preview"
              />
            </div>
          )}
        </Section>

        {/* Posters */}
        <Section title="Posters" subtitle="Upload up to 3 posters">
          <input
            id="posters"
            type="file"
            multiple
            accept="image/*"
            onChange={handlePosterUpload}
            className="block w-full cursor-pointer text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-slate-800 dark:text-slate-300 dark:file:bg-white dark:file:text-slate-900 dark:hover:file:bg-slate-100"
          />
          {!!posterPreviews.length && (
            <div className="mt-3 grid grid-cols-3 gap-3">
              {posterPreviews.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`Poster ${idx + 1}`}
                  className="aspect-[1/1] w-full rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                />
              ))}
            </div>
          )}
        </Section>

        {/* Shows */}
        {formData.status === "Now Showing" && (
          <Section title="Shows" subtitle="Add new shows; old ones are locked">
            {formData.shows.map((show, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white/60 p-4 dark:border-slate-700 dark:bg-slate-900/60"
              >
                <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Show #{idx + 1}
                    {/* {show.isNew ? "• New" : "• Locked"}  */}
                </p>

                <ShowForm
                  show={show}
                  index={idx}
                  onChange={handleShowChange}
                  onAddCollector={addCollector}
                  onRemoveCollector={removeCollector}
                  // readOnly={!show.isNew}
                />
              </div>
            ))}

            {/* ✅ Add + Cancel buttons */}
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={addShow}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:bg-slate-800 dark:text-white dark:border-slate-700 dark:hover:bg-slate-700"
              >
                + Add New Show
              </button>

              <button
                type="button"
                onClick={cancelLastNewShow}
                disabled={!formData.shows.some((s) => s.isNew)}
                className="inline-flex items-center justify-center rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 shadow-sm hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed dark:border-red-700 dark:bg-red-950/40 dark:text-red-200 dark:hover:bg-red-950/70"
              >
                Cancel New Show
              </button>
            </div>
          </Section>
        )}

        {/* Footer Buttons */}
        <div className="flex justify-between gap-3 pt-6 border-t border-slate-200 dark:border-slate-800">
          <button
            type="submit"
            disabled={loading}
            className="ml-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEdit ? "Saving Changes..." : "Saving Movie..."}
              </>
            ) : (
              <>
                <Upload size={16} />
                {isEdit ? "Save Changes" : "Save Movie"}
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
};