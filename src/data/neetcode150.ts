/**
 * NeetCode 150 —— 按专题分组、组内难度递增的复健刷题序列。
 * order 字段即推荐刷题顺序（已按组顺序展开）。
 */

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface Problem {
  order: number;
  id: number;       // LeetCode 题号
  title: string;
  slug: string;     // titleSlug，用于拉题/提交
  difficulty: Difficulty;
  group: string;    // 专题
}

// 专题顺序（复健从易到难，先打基础再上图论/DP）
export const GROUPS = [
  "Arrays & Hashing",
  "Two Pointers",
  "Sliding Window",
  "Stack",
  "Binary Search",
  "Linked List",
  "Trees",
  "Tries",
  "Heap / Priority Queue",
  "Backtracking",
  "Graphs",
  "Advanced Graphs",
  "1-D DP",
  "2-D DP",
  "Greedy",
  "Intervals",
  "Math & Geometry",
  "Bit Manipulation",
] as const;

// [id, title, slug, difficulty]
const RAW: Record<string, [number, string, string, Difficulty][]> = {
  "Arrays & Hashing": [
    [217, "Contains Duplicate", "contains-duplicate", "Easy"],
    [242, "Valid Anagram", "valid-anagram", "Easy"],
    [1, "Two Sum", "two-sum", "Easy"],
    [49, "Group Anagrams", "group-anagrams", "Medium"],
    [347, "Top K Frequent Elements", "top-k-frequent-elements", "Medium"],
    [271, "Encode and Decode Strings", "encode-and-decode-strings", "Medium"],
    [238, "Product of Array Except Self", "product-of-array-except-self", "Medium"],
    [36, "Valid Sudoku", "valid-sudoku", "Medium"],
    [128, "Longest Consecutive Sequence", "longest-consecutive-sequence", "Medium"],
  ],
  "Two Pointers": [
    [125, "Valid Palindrome", "valid-palindrome", "Easy"],
    [167, "Two Sum II", "two-sum-ii-input-array-is-sorted", "Medium"],
    [15, "3Sum", "3sum", "Medium"],
    [11, "Container With Most Water", "container-with-most-water", "Medium"],
    [42, "Trapping Rain Water", "trapping-rain-water", "Hard"],
  ],
  "Sliding Window": [
    [121, "Best Time to Buy and Sell Stock", "best-time-to-buy-and-sell-stock", "Easy"],
    [3, "Longest Substring Without Repeating Characters", "longest-substring-without-repeating-characters", "Medium"],
    [424, "Longest Repeating Character Replacement", "longest-repeating-character-replacement", "Medium"],
    [567, "Permutation in String", "permutation-in-string", "Medium"],
    [76, "Minimum Window Substring", "minimum-window-substring", "Hard"],
    [239, "Sliding Window Maximum", "sliding-window-maximum", "Hard"],
  ],
  "Stack": [
    [20, "Valid Parentheses", "valid-parentheses", "Easy"],
    [155, "Min Stack", "min-stack", "Medium"],
    [150, "Evaluate Reverse Polish Notation", "evaluate-reverse-polish-notation", "Medium"],
    [22, "Generate Parentheses", "generate-parentheses", "Medium"],
    [739, "Daily Temperatures", "daily-temperatures", "Medium"],
    [853, "Car Fleet", "car-fleet", "Medium"],
    [84, "Largest Rectangle in Histogram", "largest-rectangle-in-histogram", "Hard"],
  ],
  "Binary Search": [
    [704, "Binary Search", "binary-search", "Easy"],
    [74, "Search a 2D Matrix", "search-a-2d-matrix", "Medium"],
    [875, "Koko Eating Bananas", "koko-eating-bananas", "Medium"],
    [153, "Find Minimum in Rotated Sorted Array", "find-minimum-in-rotated-sorted-array", "Medium"],
    [33, "Search in Rotated Sorted Array", "search-in-rotated-sorted-array", "Medium"],
    [981, "Time Based Key-Value Store", "time-based-key-value-store", "Medium"],
    [4, "Median of Two Sorted Arrays", "median-of-two-sorted-arrays", "Hard"],
  ],
  "Linked List": [
    [206, "Reverse Linked List", "reverse-linked-list", "Easy"],
    [21, "Merge Two Sorted Lists", "merge-two-sorted-lists", "Easy"],
    [143, "Reorder List", "reorder-list", "Medium"],
    [19, "Remove Nth Node From End of List", "remove-nth-node-from-end-of-list", "Medium"],
    [138, "Copy List with Random Pointer", "copy-list-with-random-pointer", "Medium"],
    [2, "Add Two Numbers", "add-two-numbers", "Medium"],
    [141, "Linked List Cycle", "linked-list-cycle", "Easy"],
    [287, "Find the Duplicate Number", "find-the-duplicate-number", "Medium"],
    [146, "LRU Cache", "lru-cache", "Medium"],
    [23, "Merge k Sorted Lists", "merge-k-sorted-lists", "Hard"],
    [25, "Reverse Nodes in k-Group", "reverse-nodes-in-k-group", "Hard"],
  ],
  "Trees": [
    [226, "Invert Binary Tree", "invert-binary-tree", "Easy"],
    [104, "Maximum Depth of Binary Tree", "maximum-depth-of-binary-tree", "Easy"],
    [543, "Diameter of Binary Tree", "diameter-of-binary-tree", "Easy"],
    [110, "Balanced Binary Tree", "balanced-binary-tree", "Easy"],
    [100, "Same Tree", "same-tree", "Easy"],
    [572, "Subtree of Another Tree", "subtree-of-another-tree", "Easy"],
    [235, "Lowest Common Ancestor of a BST", "lowest-common-ancestor-of-a-binary-search-tree", "Medium"],
    [102, "Binary Tree Level Order Traversal", "binary-tree-level-order-traversal", "Medium"],
    [199, "Binary Tree Right Side View", "binary-tree-right-side-view", "Medium"],
    [1448, "Count Good Nodes in Binary Tree", "count-good-nodes-in-binary-tree", "Medium"],
    [98, "Validate Binary Search Tree", "validate-binary-search-tree", "Medium"],
    [230, "Kth Smallest Element in a BST", "kth-smallest-element-in-a-bst", "Medium"],
    [105, "Construct Binary Tree from Preorder and Inorder", "construct-binary-tree-from-preorder-and-inorder-traversal", "Medium"],
    [124, "Binary Tree Maximum Path Sum", "binary-tree-maximum-path-sum", "Hard"],
    [297, "Serialize and Deserialize Binary Tree", "serialize-and-deserialize-binary-tree", "Hard"],
  ],
  "Tries": [
    [208, "Implement Trie (Prefix Tree)", "implement-trie-prefix-tree", "Medium"],
    [211, "Design Add and Search Words Data Structure", "design-add-and-search-words-data-structure", "Medium"],
    [212, "Word Search II", "word-search-ii", "Hard"],
  ],
  "Heap / Priority Queue": [
    [703, "Kth Largest Element in a Stream", "kth-largest-element-in-a-stream", "Easy"],
    [1046, "Last Stone Weight", "last-stone-weight", "Easy"],
    [973, "K Closest Points to Origin", "k-closest-points-to-origin", "Medium"],
    [215, "Kth Largest Element in an Array", "kth-largest-element-in-an-array", "Medium"],
    [621, "Task Scheduler", "task-scheduler", "Medium"],
    [355, "Design Twitter", "design-twitter", "Medium"],
    [295, "Find Median from Data Stream", "find-median-from-data-stream", "Hard"],
  ],
  "Backtracking": [
    [78, "Subsets", "subsets", "Medium"],
    [39, "Combination Sum", "combination-sum", "Medium"],
    [46, "Permutations", "permutations", "Medium"],
    [90, "Subsets II", "subsets-ii", "Medium"],
    [40, "Combination Sum II", "combination-sum-ii", "Medium"],
    [79, "Word Search", "word-search", "Medium"],
    [131, "Palindrome Partitioning", "palindrome-partitioning", "Medium"],
    [17, "Letter Combinations of a Phone Number", "letter-combinations-of-a-phone-number", "Medium"],
    [51, "N-Queens", "n-queens", "Hard"],
  ],
  "Graphs": [
    [200, "Number of Islands", "number-of-islands", "Medium"],
    [133, "Clone Graph", "clone-graph", "Medium"],
    [695, "Max Area of Island", "max-area-of-island", "Medium"],
    [417, "Pacific Atlantic Water Flow", "pacific-atlantic-water-flow", "Medium"],
    [130, "Surrounded Regions", "surrounded-regions", "Medium"],
    [994, "Rotting Oranges", "rotting-oranges", "Medium"],
    [286, "Walls and Gates", "walls-and-gates", "Medium"],
    [207, "Course Schedule", "course-schedule", "Medium"],
    [210, "Course Schedule II", "course-schedule-ii", "Medium"],
    [684, "Redundant Connection", "redundant-connection", "Medium"],
    [323, "Number of Connected Components in an Undirected Graph", "number-of-connected-components-in-an-undirected-graph", "Medium"],
    [261, "Graph Valid Tree", "graph-valid-tree", "Medium"],
    [127, "Word Ladder", "word-ladder", "Hard"],
  ],
  "Advanced Graphs": [
    [332, "Reconstruct Itinerary", "reconstruct-itinerary", "Hard"],
    [1584, "Min Cost to Connect All Points", "min-cost-to-connect-all-points", "Medium"],
    [743, "Network Delay Time", "network-delay-time", "Medium"],
    [787, "Cheapest Flights Within K Stops", "cheapest-flights-within-k-stops", "Medium"],
    [778, "Swim in Rising Water", "swim-in-rising-water", "Hard"],
    [269, "Alien Dictionary", "alien-dictionary", "Hard"],
  ],
  "1-D DP": [
    [70, "Climbing Stairs", "climbing-stairs", "Easy"],
    [746, "Min Cost Climbing Stairs", "min-cost-climbing-stairs", "Easy"],
    [198, "House Robber", "house-robber", "Medium"],
    [213, "House Robber II", "house-robber-ii", "Medium"],
    [5, "Longest Palindromic Substring", "longest-palindromic-substring", "Medium"],
    [647, "Palindromic Substrings", "palindromic-substrings", "Medium"],
    [91, "Decode Ways", "decode-ways", "Medium"],
    [322, "Coin Change", "coin-change", "Medium"],
    [152, "Maximum Product Subarray", "maximum-product-subarray", "Medium"],
    [139, "Word Break", "word-break", "Medium"],
    [300, "Longest Increasing Subsequence", "longest-increasing-subsequence", "Medium"],
    [416, "Partition Equal Subset Sum", "partition-equal-subset-sum", "Medium"],
  ],
  "2-D DP": [
    [62, "Unique Paths", "unique-paths", "Medium"],
    [1143, "Longest Common Subsequence", "longest-common-subsequence", "Medium"],
    [309, "Best Time to Buy and Sell Stock with Cooldown", "best-time-to-buy-and-sell-stock-with-cooldown", "Medium"],
    [518, "Coin Change II", "coin-change-ii", "Medium"],
    [494, "Target Sum", "target-sum", "Medium"],
    [97, "Interleaving String", "interleaving-string", "Medium"],
    [72, "Edit Distance", "edit-distance", "Medium"],
    [329, "Longest Increasing Path in a Matrix", "longest-increasing-path-in-a-matrix", "Hard"],
    [115, "Distinct Subsequences", "distinct-subsequences", "Hard"],
    [312, "Burst Balloons", "burst-balloons", "Hard"],
    [10, "Regular Expression Matching", "regular-expression-matching", "Hard"],
  ],
  "Greedy": [
    [53, "Maximum Subarray", "maximum-subarray", "Medium"],
    [55, "Jump Game", "jump-game", "Medium"],
    [45, "Jump Game II", "jump-game-ii", "Medium"],
    [134, "Gas Station", "gas-station", "Medium"],
    [846, "Hand of Straights", "hand-of-straights", "Medium"],
    [1899, "Merge Triplets to Form Target Triplet", "merge-triplets-to-form-target-triplet", "Medium"],
    [763, "Partition Labels", "partition-labels", "Medium"],
    [678, "Valid Parenthesis String", "valid-parenthesis-string", "Medium"],
  ],
  "Intervals": [
    [57, "Insert Interval", "insert-interval", "Medium"],
    [56, "Merge Intervals", "merge-intervals", "Medium"],
    [435, "Non-overlapping Intervals", "non-overlapping-intervals", "Medium"],
    [252, "Meeting Rooms", "meeting-rooms", "Easy"],
    [253, "Meeting Rooms II", "meeting-rooms-ii", "Medium"],
    [1851, "Minimum Interval to Include Each Query", "minimum-interval-to-include-each-query", "Hard"],
  ],
  "Math & Geometry": [
    [202, "Happy Number", "happy-number", "Easy"],
    [66, "Plus One", "plus-one", "Easy"],
    [48, "Rotate Image", "rotate-image", "Medium"],
    [54, "Spiral Matrix", "spiral-matrix", "Medium"],
    [73, "Set Matrix Zeroes", "set-matrix-zeroes", "Medium"],
    [50, "Pow(x, n)", "powx-n", "Medium"],
    [43, "Multiply Strings", "multiply-strings", "Medium"],
    [2013, "Detect Squares", "detect-squares", "Medium"],
  ],
  "Bit Manipulation": [
    [136, "Single Number", "single-number", "Easy"],
    [191, "Number of 1 Bits", "number-of-1-bits", "Easy"],
    [338, "Counting Bits", "counting-bits", "Easy"],
    [190, "Reverse Bits", "reverse-bits", "Easy"],
    [268, "Missing Number", "missing-number", "Easy"],
    [371, "Sum of Two Integers", "sum-of-two-integers", "Medium"],
    [7, "Reverse Integer", "reverse-integer", "Medium"],
  ],
};

export const PROBLEMS: Problem[] = (() => {
  const out: Problem[] = [];
  let order = 1;
  for (const group of GROUPS) {
    for (const [id, title, slug, difficulty] of RAW[group]) {
      out.push({ order: order++, id, title, slug, difficulty, group });
    }
  }
  return out;
})();

export function bySlug(slug: string): Problem | undefined {
  return PROBLEMS.find((p) => p.slug === slug);
}

export function byId(id: number): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}

/** 支持用 题号 / slug / order 模糊定位一道题 */
export function resolve(key: string): Problem | undefined {
  const n = Number(key);
  if (!Number.isNaN(n)) {
    return byId(n) || PROBLEMS.find((p) => p.order === n);
  }
  return bySlug(key) || PROBLEMS.find((p) => p.slug.includes(key.toLowerCase()));
}
