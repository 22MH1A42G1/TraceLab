import type { AlgorithmExample, Language } from './types';

export const ALGORITHM_EXAMPLES: AlgorithmExample[] = [
  // PYTHON EXAMPLES
  {
    id: 'py-selection-sort',
    title: 'Selection Sort',
    category: 'Sorting',
    description: 'Finds the minimum element in the unsorted region and swaps it into position.',
    language: 'python',
    code: `def selection_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        min_idx = i
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j
        if min_idx != i:
            arr[i], arr[min_idx] = arr[min_idx], arr[i]
            print(f"Pass {i + 1}: swapped index {i} and {min_idx} -> {arr}")
    return arr

numbers = [42, 18, 65, 29, 9, 51, 23]
print("Initial:", numbers)
sorted_nums = selection_sort(numbers)
print("Sorted:", sorted_nums)
`,
  },
  {
    id: 'py-binary-search',
    title: 'Binary Search',
    category: 'Searching',
    description: 'Repeatedly halves a sorted list to locate a target value in logarithmic time.',
    language: 'python',
    code: `def binary_search(arr, target):
    left = 0
    right = len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        guess = arr[mid]
        print(f"Checking index {mid} (value {guess})")
        if guess == target:
            return mid
        elif guess < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [4, 11, 19, 27, 35, 48, 56, 63, 79, 92]
target = 56
index = binary_search(arr, target)
print(f"Found {target} at index {index}")
`,
  },
  {
    id: 'py-bubble-sort',
    title: 'Bubble Sort',
    category: 'Sorting',
    description: 'Compares adjacent elements and bubbles larger values toward the end each pass.',
    language: 'python',
    code: `def bubble_sort(arr):
    n = len(arr)
    swaps = 0
    for i in range(n - 1):
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swaps += 1
        print(f"After pass {i + 1}: {arr}")
    return swaps

arr = [38, 12, 47, 7, 25, 19]
total_swaps = bubble_sort(arr)
print(f"Sorted in {total_swaps} swaps: {arr}")
`,
  },
  {
    id: 'py-fibonacci',
    title: 'Fibonacci (Recursion)',
    category: 'Recursion',
    description: 'Illustrates recursive call stacks and return values with a sequence array.',
    language: 'python',
    code: `def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

results = []
for i in range(7):
    val = fib(i)
    results.append(val)
    print(f"fib({i}) = {val}")

print("Sequence:", results)
`,
  },

  // JAVASCRIPT EXAMPLES
  {
    id: 'js-selection-sort',
    title: 'Selection Sort',
    category: 'Sorting',
    description: 'Sorts an array in place by repeatedly selecting the smallest remaining item.',
    language: 'javascript',
    code: `function selectionSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let min_idx = i;
    for (let j = i + 1; j < n; j++) {
      if (arr[j] < arr[min_idx]) {
        min_idx = j;
      }
    }
    if (min_idx !== i) {
      const temp = arr[i];
      arr[i] = arr[min_idx];
      arr[min_idx] = temp;
      console.log("Pass " + (i + 1) + ":", arr.join(", "));
    }
  }
  return arr;
}

const arr = [45, 16, 72, 28, 11, 54, 31];
console.log("Initial:", arr.join(", "));
const sorted = selectionSort(arr);
console.log("Sorted:", sorted.join(", "));
`,
  },
  {
    id: 'js-binary-search',
    title: 'Binary Search',
    category: 'Searching',
    description: 'Narrow down the search window using left, right, and mid index pointers.',
    language: 'javascript',
    code: `function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const current = arr[mid];
    console.log("Checking mid=" + mid + ", value=" + current);
    if (current === target) {
      return mid;
    } else if (current < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}

const arr = [3, 9, 14, 22, 31, 44, 58, 67, 81, 95];
const target = 67;
const foundIndex = binarySearch(arr, target);
console.log("Found " + target + " at index " + foundIndex);
`,
  },
  {
    id: 'js-insertion-sort',
    title: 'Insertion Sort',
    category: 'Sorting',
    description: 'Builds the sorted prefix one item at a time by shifting larger elements right.',
    language: 'javascript',
    code: `function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j = j - 1;
    }
    arr[j + 1] = key;
    console.log("Inserted " + key + ":", arr.join(", "));
  }
  return arr;
}

const arr = [29, 10, 44, 15, 37, 8];
console.log("Start:", arr.join(", "));
insertionSort(arr);
console.log("Final:", arr.join(", "));
`,
  },
  {
    id: 'js-fibonacci-dp',
    title: 'Fibonacci (Dynamic Programming)',
    category: 'Dynamic Programming',
    description: 'Builds the Fibonacci table iteratively while inspecting array growth.',
    language: 'javascript',
    code: `function buildFibonacci(count) {
  const dp = [0, 1];
  for (let i = 2; i < count; i++) {
    const next = dp[i - 1] + dp[i - 2];
    dp.push(next);
    console.log("dp[" + i + "] = " + next);
  }
  return dp;
}

const sequence = buildFibonacci(9);
console.log("Sequence:", sequence.join(", "));
`,
  },

  // C++ EXAMPLES
  {
    id: 'cpp-selection-sort',
    title: 'Selection Sort',
    category: 'Sorting',
    description: 'Sorts a std::vector<int> by scanning for min_idx and swapping elements.',
    language: 'cpp',
    code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> arr = {42, 18, 65, 29, 9, 51, 23};
    int n = arr.size();
    cout << "Initial array ready (" << n << " items)" << endl;

    for (int i = 0; i < n - 1; i++) {
        int min_idx = i;
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[min_idx]) {
                min_idx = j;
            }
        }
        if (min_idx != i) {
            swap(arr[i], arr[min_idx]);
            cout << "Swapped index " << i << " and " << min_idx << endl;
        }
    }

    cout << "Sorted:";
    for (int k = 0; k < n; k++) {
        cout << " " << arr[k];
    }
    cout << endl;
    return 0;
}
`,
  },
  {
    id: 'cpp-binary-search',
    title: 'Binary Search',
    category: 'Searching',
    description: 'Halves a sorted vector using left, right, and mid index pointers.',
    language: 'cpp',
    code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> arr = {5, 12, 19, 24, 33, 47, 58, 69, 82, 94};
    int target = 58;
    int left = 0;
    int right = static_cast<int>(arr.size()) - 1;
    int found = -1;

    while (left <= right) {
        int mid = left + (right - left) / 2;
        int value = arr[mid];
        cout << "Checking mid=" << mid << " value=" << value << endl;
        if (value == target) {
            found = mid;
            break;
        } else if (value < target) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }

    cout << "Result index: " << found << endl;
    return 0;
}
`,
  },
  {
    id: 'cpp-bubble-sort',
    title: 'Bubble Sort',
    category: 'Sorting',
    description: 'Counts swaps while bubbling larger numbers to the end of the vector.',
    language: 'cpp',
    code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> arr = {34, 15, 49, 8, 27, 19};
    int n = arr.size();
    int swaps = 0;

    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                swap(arr[j], arr[j + 1]);
                swaps++;
            }
        }
        cout << "Completed pass " << (i + 1) << " (swaps=" << swaps << ")" << endl;
    }

    cout << "Sorted:";
    for (int x : arr) {
        cout << " " << x;
    }
    cout << endl;
    return 0;
}
`,
  },
  {
    id: 'cpp-fibonacci',
    title: 'Fibonacci (Dynamic Programming)',
    category: 'Dynamic Programming',
    description: 'Generates the Fibonacci sequence iteratively inside a std::vector<int>.',
    language: 'cpp',
    code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int count = 9;
    vector<int> dp = {0, 1};

    for (int i = 2; i < count; i++) {
        int next = dp[i - 1] + dp[i - 2];
        dp.push_back(next);
        cout << "dp[" << i << "] = " << next << endl;
    }

    int sum = 0;
    for (int x : dp) {
        sum += x;
    }
    cout << "Sum of first " << count << " terms: " << sum << endl;
    return 0;
}
`,
  },
];

export function getDefaultCodeByLang(): Record<Language, string> {
  return {
    python: ALGORITHM_EXAMPLES.find((e) => e.id === 'py-selection-sort')!.code,
    javascript: ALGORITHM_EXAMPLES.find((e) => e.id === 'js-selection-sort')!.code,
    cpp: ALGORITHM_EXAMPLES.find((e) => e.id === 'cpp-selection-sort')!.code,
  };
}

export function getExamplesForLanguage(language: Language): AlgorithmExample[] {
  return ALGORITHM_EXAMPLES.filter((e) => e.language === language);
}
