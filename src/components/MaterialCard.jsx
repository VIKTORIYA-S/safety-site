// src/components/MaterialCard.jsx
import { getVideoThumbnail, getLinkThumbnail } from "../utils/materialHelpers";
import defaultImg from "../assets/images/document.png";

// Куда ведёт карточка: ссылки открывают linkUrl, остальное fileUrl
function getHref(item) {
  return item.fileType === "link" ? item.linkUrl : item.fileUrl;
}

// Просим у Cloudinary лёгкую версию картинки (формат, качество, ширина до 800 px)
function optimize(url) {
  if (!url || !url.includes("/image/upload/")) return url;
  return url.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_limit,w_800/");
}

// Какая картинка стоит на карточке
function getImage(item) {
  if (item.thumbnailUrl) return optimize(item.thumbnailUrl);
  if (item.fileType === "image") return optimize(item.fileUrl);
  if (item.fileType === "video") return getVideoThumbnail(item.fileUrl);
  if (item.fileType === "link") return getLinkThumbnail(item) || defaultImg;
  return defaultImg; // PDF и всё остальное
}

function MaterialCard({ item }) {
  return (
    <a
      className="material-card"
      href={getHref(item)}
      target="_blank"
      rel="noreferrer"
    >
      <img className="material-card__img" src={getImage(item)} alt="" />
      <span className="material-card__title">{item.text}</span>
    </a>
  );
}

export default MaterialCard;