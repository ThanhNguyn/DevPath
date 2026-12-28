export const DEMO_SESSION_UNIT_ID = 'py-functions'

export type ProbeOption = { id: string; label: string }

export const PROBE = {
  prompt: 'Đoạn code sau in ra gì?',
  code: `def add_item(item, bucket=[]):
    bucket.append(item)
    return bucket

print(add_item(1), add_item(2))`,
  options: [
    { id: 'a', label: '[1] [2]' },
    { id: 'b', label: '[1] [1, 2]' },
    { id: 'c', label: '[1] [1]' },
    { id: 'd', label: 'Lỗi TypeError vì thiếu bucket' },
  ] as ProbeOption[],
  correctId: 'b',
  correctExplanation:
    'Giá trị mặc định bucket=[] được tạo một lần khi định nghĩa hàm, nên cả hai lần gọi dùng chung một list: [1] rồi [1, 2].',
  wrongExplanation:
    'Giá trị mặc định bucket=[] được tạo một lần lúc định nghĩa hàm và dùng chung cho mọi lần gọi, nên lần hai nối tiếp vào list cũ. Đáp án đúng là [1] [1, 2].',
  wrongFocus: 'Điểm cần chú ý khi học: không dùng list/dict làm giá trị mặc định; hãy dùng None rồi tạo mới bên trong hàm.',
} as const

export const LEARN_BRIEF = {
  title: 'Hàm, tham số & phạm vi',
  lead: 'Hàm gom một việc vào một khối có tên, nhận đầu vào qua tham số và trả kết quả bằng return. Học xong unit này bạn cần giải thích được 3 ý dưới đây và viết lại một hàm ngắn.',
  sections: [
    {
      title: '01 · Tham số vị trí, từ khóa & mặc định',
      body: 'Tham số vị trí truyền theo thứ tự. Tham số từ khóa truyền bằng tên. Tham số mặc định chỉ được đánh giá một lần lúc định nghĩa hàm — vì vậy tránh dùng list hoặc dict làm mặc định; dùng None rồi khởi tạo bên trong hàm khi cần.',
      code: `def greet(name, title="anh", *, upper=False):
    text = f"{title} {name}"
    return text.upper() if upper else text

greet("Minh")                # "anh Minh"
greet("Minh", upper=True)    # "ANH MINH"`,
    },
    {
      title: '02 · Trả về giá trị',
      body: 'return kết thúc hàm và trả giá trị cho nơi gọi. Hàm không có return (hoặc return trống) trả về None. Một hàm nên làm một việc rõ ràng; tách phần xử lý và phần định dạng khi thân hàm bắt đầu dài.',
      code: `def format_items(items, prefix=""):
    body = ", ".join(str(item) for item in items)
    return f"{prefix}: {body}" if prefix else body`,
    },
    {
      title: '03 · Phạm vi biến: local, global, closure',
      body: 'Biến gán bên trong hàm là local, chỉ sống trong lần gọi đó. Muốn đọc biến ngoài thì đọc trực tiếp được; muốn gán lại biến ngoài cần khai báo global (hạn chế dùng). Hàm lồng nhau có thể ghi nhớ biến của hàm cha — đó là closure.',
      code: `def make_counter():
    count = 0
    def next_value():
        nonlocal count
        count += 1
        return count
    return next_value`,
    },
  ],
  sources: [
    {
      label: 'Python Tutorial · Defining Functions',
      url: 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions',
      focus: 'Đọc mục “Default Argument Values” và “Keyword Arguments” — khoảng 5 phút.',
    },
    {
      label: 'Python Tutorial · Scopes and Namespaces',
      url: 'https://docs.python.org/3/tutorial/classes.html#python-scopes-and-namespaces',
      focus: 'Đọc phần tóm tắt ví dụ về phạm vi local/global và nonlocal.',
    },
  ],
} as const

export const PROVE = {
  title: 'Viết hàm format_items',
  brief:
    'Viết hàm `format_items(items, prefix="")` trả về chuỗi gồm các phần tử trong `items` nối với nhau bằng dấu phẩy và khoảng trắng. Nếu `prefix` khác rỗng, đặt prefix ở đầu, theo dạng `prefix: phần còn lại`. Không cần xử lý danh sách rỗng phức tạp.',
  criteria: [
    {
      id: 'purpose',
      label: 'Hiểu tác dụng',
      detail: 'Định nghĩa đúng hàm summarize/format_items và trả về chuỗi kết quả bằng return.',
    },
    {
      id: 'reading',
      label: 'Đọc hiểu code',
      detail: 'Dùng prefix khi định dạng và ghép các phần tử bằng join hoặc vòng lặp.',
    },
    {
      id: 'syntax',
      label: 'Cú pháp trọng tâm',
      detail: 'Chữ ký hàm khai báo tham số mặc định prefix="" đúng cách.',
    },
  ],
} as const

export type CriterionResult = {
  id: string
  label: string
  passed: boolean
  evidence: string
}

export const MAX_PROVE_ATTEMPTS = 2

/**
 * Chấm demo phía client: kiểm tra sự hiện diện của các thành phần trọng tâm,
 * không chạy code Python thật. Kết quả chỉ để minh hoạ luồng Prove.
 */
export function evaluateProveCode(code: string): CriterionResult[] {
  const hasFunction = /def\s+\w+\s*\(/.test(code)
  const hasReturn = /\breturn\b/.test(code)
  const usesPrefix = /\bprefix\b/.test(code)
  const joinsItems = /\.join\s*\(/.test(code) || /\bfor\b/.test(code)
  const hasDefaultPrefix = /def\s+\w+\s*\([^)]*prefix\s*=\s*(""|'')?[^)]*\)/.test(code)

  return [
    {
      id: 'purpose',
      label: PROVE.criteria[0].label,
      passed: hasFunction && hasReturn,
      evidence:
        hasFunction && hasReturn
          ? 'Có định nghĩa hàm và trả về giá trị bằng return.'
          : 'Thiếu def cho hàm hoặc thiếu return trả kết quả.',
    },
    {
      id: 'reading',
      label: PROVE.criteria[1].label,
      passed: usesPrefix && joinsItems,
      evidence:
        usesPrefix && joinsItems
          ? 'Có dùng prefix và ghép các phần tử bằng join hoặc vòng lặp.'
          : 'Chưa dùng prefix hoặc chưa ghép các phần tử trong items.',
    },
    {
      id: 'syntax',
      label: PROVE.criteria[2].label,
      passed: hasDefaultPrefix,
      evidence: hasDefaultPrefix
        ? 'Chữ ký hàm có tham số mặc định prefix.'
        : 'Chưa khai báo tham số mặc định prefix trong chữ ký hàm.',
    },
  ]
}
