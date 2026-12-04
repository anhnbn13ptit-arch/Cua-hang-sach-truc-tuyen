// Tìm kiếm không phân biệt dấu tiếng Việt và hoa/thường.
// Gõ "nha gia kim" vẫn ra "Nhà giả kim"; gõ "giả" chỉ cần khớp "gia" có dấu bất kỳ.

const VIETNAMESE_GROUPS: Record<string, string> = {
  a: "aàáảãạăằắẳẵặâầấẩẫậ",
  e: "eèéẻẽẹêềếểễệ",
  i: "iìíỉĩị",
  o: "oòóỏõọôồốổỗộơờớởỡợ",
  u: "uùúủũụưừứửữự",
  y: "yỳýỷỹỵ",
  d: "dđ"
};

const MAX_TERMS = 8;
const MAX_TERM_LENGTH = 50;

const stripDiacritics = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Biến một từ thành regex: mỗi nguyên âm khớp với mọi biến thể có dấu
const termToPattern = (term: string): string =>
  [...stripDiacritics(term)]
    .map((char) => {
      const group = VIETNAMESE_GROUPS[char];
      if (!group) return escapeRegex(char);
      return `[${group}${group.toUpperCase()}]`;
    })
    .join("");

// Mỗi từ trong câu tìm kiếm đều phải xuất hiện trong tên sách, tác giả hoặc ISBN
export const buildSearchConditions = (search: string) =>
  search
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, MAX_TERMS)
    .map((term) => {
      const pattern = {
        $regex: termToPattern(term.slice(0, MAX_TERM_LENGTH)),
        $options: "i"
      };

      return {
        $or: [{ title: pattern }, { authors: pattern }, { isbn: pattern }]
      };
    });