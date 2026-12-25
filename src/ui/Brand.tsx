import wordmark from "./shimetoko.svg";
import styles from "./Brand.module.css";

export function Brand() {
  return (
    <img
      className={styles.wordmark}
      src={wordmark}
      width="380"
      height="96"
      alt="しめとこ。"
    />
  );
}
