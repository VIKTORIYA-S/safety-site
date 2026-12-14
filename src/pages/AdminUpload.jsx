import { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { TEACHER_FOLDERS } from "../data/teacherFolders";

// Замените на свои значения из Cloudinary (Dashboard → Settings → Upload)
const CLOUD_NAME = "prwnb7wo";
const UPLOAD_PRESET = "safety-site-uploads";

// Разделы сайта. hasSubpages: true — есть подстраницы (Педагоги/Батьки/Дошкільнята)
const SECTIONS = [
  { value: "normative", label: "Нормативно-правова база", hasSubpages: false },
  { value: "civil", label: "Цивільний захист", hasSubpages: false },
  { value: "fire", label: "Пожежна безпека", hasSubpages: true },
  { value: "mine", label: "Мінна безпека", hasSubpages: true },
  { value: "road", label: "Безпека дорожнього руху", hasSubpages: true },
  { value: "personal", label: "Особиста безпека", hasSubpages: true },
  { value: "medical", label: "Домедична допомога", hasSubpages: true },
  { value: "psychology", label: "Психологічна безпека та ментальне здоров'я", hasSubpages: true },
];

const SUBPAGES = [
  { value: "teachers", label: "Педагоги" },
  { value: "parents", label: "Батьки" },
  { value: "kids", label: "Дошкільнята" },
];

const FILE_TYPES = [
  { value: "link", label: "Посилання на матеріал (з обкладинкою)", needsFile: false },
  { value: "image", label: "Картинка (файл)", needsFile: true },
  { value: "pdf", label: "PDF-документ (файл)", needsFile: true },
  { value: "video", label: "Відео (файл)", needsFile: true },
];

const TYPE_ICONS = {
  image: "🖼️",
  pdf: "📄",
  video: "▶️",
  link: "🔗",
};

async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    { method: "POST", body: formData }
  );

  if (!res.ok) {
    throw new Error("Помилка завантаження файлу в Cloudinary");
  }

  const data = await res.json();
  return data.secure_url;
}

function AdminUpload() {
  const navigate = useNavigate();

async function handleLogout() {
    await signOut(auth);
    navigate("/");
  }
  const [section, setSection] = useState(SECTIONS[0].value);
  const [subpage, setSubpage] = useState(SUBPAGES[0].value);
  const [folder, setFolder] = useState(TEACHER_FOLDERS[0].value);
  const [fileType, setFileType] = useState(FILE_TYPES[0].value);
  const [file, setFile] = useState(null);
  const [linkUrl, setLinkUrl] = useState("");
  // const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const [materials, setMaterials] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editLink, setEditLink] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [editCover, setEditCover] = useState(null);

  const sectionInfo = SECTIONS.find((s) => s.value === section);
  const typeInfo = FILE_TYPES.find((t) => t.value === fileType);

  async function fetchMaterials() {
    setLoadingList(true);
    const constraints = [where("section", "==", section)];
    if (sectionInfo.hasSubpages) {
      constraints.push(where("subpage", "==", subpage));
    }
    constraints.push(orderBy("createdAt", "desc"));

    const q = query(collection(db, "materials"), ...constraints);
    const snapshot = await getDocs(q);
    let list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (sectionInfo.hasSubpages && subpage === "teachers") {
      list = list.filter((m) => m.folder === folder);
    }
    setMaterials(list);
    setLoadingList(false);
  }

  useEffect(() => {
    fetchMaterials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, subpage, folder]);

  async function handleDelete(id) {
    if (!window.confirm("Видалити цей матеріал? Дію не можна скасувати.")) {
      return;
    }
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, "materials", id));
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error(err);
      alert("Помилка видалення: " + err.message);
    } finally {
      setDeletingId(null);
    }
  }

  function startEdit(m) {
    setEditingId(m.id);
    setEditText(m.text || "");
    setEditLink(m.linkUrl || "");
    setEditCover(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSave(m) {
    if (m.fileType === "link" && !editLink.trim()) {
      alert("Вкажіть посилання");
      return;
    }
    setSavingId(m.id);
    try {
      const changes = { text: editText.trim() };
      if (m.fileType === "link") {
        changes.linkUrl = editLink.trim();
      }
      if (editCover) {
        changes.thumbnailUrl = await uploadToCloudinary(editCover);
      }
      await updateDoc(doc(db, "materials", m.id), changes);
      setMaterials((prev) =>
        prev.map((item) => (item.id === m.id ? { ...item, ...changes } : item))
      );
      setEditingId(null);
    } catch (err) {
      console.error(err);
      alert("Помилка збереження: " + err.message);
    } finally {
      setSavingId(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    // Для разделов с подстраницами обложка желательна: напомним, если её нет
    if (
      sectionInfo.hasSubpages &&
      fileType === "link" &&
      !coverFile &&
      !window.confirm(
        "Обкладинку не вибрано. На картці буде стандартна картинка. Додати матеріал без обкладинки?"
      )
    ) {
      return;
    }

    setUploading(true);

    try {
      const docData = {
        section,
        fileType,
        text,
        createdAt: serverTimestamp(),
      };

      if (sectionInfo.hasSubpages) {
        docData.subpage = subpage;
        if (subpage === "teachers") {
          docData.folder = folder;
        }
      }

      if (typeInfo.needsFile) {
        if (!file) throw new Error("Оберіть файл для завантаження");
        docData.fileUrl = await uploadToCloudinary(file);
      } else {
        if (!linkUrl.trim()) throw new Error("Вкажіть посилання");
        docData.linkUrl = linkUrl.trim();
      }
      if (coverFile) {
        docData.thumbnailUrl = await uploadToCloudinary(coverFile);
      }
      await addDoc(collection(db, "materials"), docData);

      setMessage("✅ Матеріал успішно завантажено!");
      setFile(null);
      setCoverFile(null);
      setLinkUrl("");
      setText("");
      e.target.reset();

      fetchMaterials();
    } catch (err) {
      console.error(err);
      setMessage("❌ Помилка: " + err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="admin-upload">
      <h2>Додати матеріал</h2>
      <button type="button" onClick={handleLogout}>Вийти</button>
      <form onSubmit={handleSubmit}>
        <label>
          Розділ:
          <select value={section} onChange={(e) => setSection(e.target.value)}>
            {SECTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>

        {sectionInfo.hasSubpages && (
          <label>
            Підсторінка:
            <select value={subpage} onChange={(e) => setSubpage(e.target.value)}>
              {SUBPAGES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
        )}
        {sectionInfo.hasSubpages && subpage === "teachers" && (
          <label>
            Папка:
            <select value={folder} onChange={(e) => setFolder(e.target.value)}>
              {TEACHER_FOLDERS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </label>
        )}

        <label>
          Тип матеріалу:
          <select value={fileType} onChange={(e) => setFileType(e.target.value)}>
            {FILE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>

        {typeInfo.needsFile ? (
          <label>
            Файл:
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </label>
        ) : (
          <>
            <label>
              Посилання:
              <input
                type="url"
                placeholder="https://drive.google.com/..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </label>
            {/* <label>
              Картинка-превʼю (необовʼязково):
              <input
                type="url"
                placeholder="https://..."
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
              />
            </label> */}
          </>
        )}
  {fileType !== "image" && sectionInfo.hasSubpages && (
  <label>
    Обкладинка: картинка для картки матеріалу (16:9)
    <input
      type="file"
      accept="image/*"
      onChange={(e) => setCoverFile(e.target.files[0])}
    />
  </label>
)}
        <label>
          Текст / підпис:
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>

        <button type="submit" disabled={uploading}>
          {uploading ? "Завантаження..." : "Завантажити"}
        </button>
      </form>

      {message && <p>{message}</p>}

      <hr />

      <h3>
        Матеріали розділу «{sectionInfo.label}
        {sectionInfo.hasSubpages
          ? ` → ${SUBPAGES.find((s) => s.value === subpage)?.label}`
          : ""}
        {sectionInfo.hasSubpages && subpage === "teachers"
          ? ` → ${TEACHER_FOLDERS.find((f) => f.value === folder)?.label}`
          : ""}
        »
      </h3>

      {loadingList ? (
        <p>Завантаження списку...</p>
      ) : materials.length === 0 ? (
        <p>Матеріалів поки немає.</p>
      ) : (
        <ul className="admin-materials-list">
          {materials.map((m) =>
            editingId === m.id ? (
              <li key={m.id} className="admin-materials-item">
                <div className="admin-edit">
                  <label>
                    Підпис:
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      autoFocus
                    />
                  </label>
                  {m.fileType === "link" && (
                    <label>
                      Посилання:
                      <input
                        type="url"
                        value={editLink}
                        onChange={(e) => setEditLink(e.target.value)}
                      />
                    </label>
                  )}
                  {sectionInfo.hasSubpages && m.fileType !== "image" && (
                    <label>
                      Обкладинка:{" "}
                      {m.thumbnailUrl
                        ? "є (оберіть файл, щоб замінити)"
                        : "немає (оберіть файл, щоб додати)"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setEditCover(e.target.files[0] || null)}
                      />
                    </label>
                  )}
                  <div className="admin-edit__buttons">
                    <button
                      type="button"
                      onClick={() => handleSave(m)}
                      disabled={savingId === m.id}
                    >
                      {savingId === m.id ? "Збереження..." : "Зберегти"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      disabled={savingId === m.id}
                    >
                      Скасувати
                    </button>
                  </div>
                </div>
              </li>
            ) : (
              <li key={m.id} className="admin-materials-item">
                <span>{TYPE_ICONS[m.fileType] || "📁"}</span>
                <span>{m.text || "(без підпису)"}</span>
                <button type="button" onClick={() => startEdit(m)}>
                  Редагувати
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(m.id)}
                  disabled={deletingId === m.id}
                >
                  {deletingId === m.id ? "Видалення..." : "Видалити"}
                </button>
              </li>
            )
          )}
        </ul>
      )}
    </div>
  );
}

export default AdminUpload;