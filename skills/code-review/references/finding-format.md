# Finding format

Return a list of findings. For each finding, give:

- **Location:** `file:line`, in the diff when possible.
- **Problem:** one or two sentences.
- **Evidence:** the code, the command output, or the measurement that shows the problem.
- **Severity:** must-fix, suggested, pre-existing, or simplification.
- **Confidence:** 0 to 100. 80 or more means verified end to end, by a trace or a measurement. 50 to 79 means likely, not fully verified. Do not report a finding below 50.
- **Recommendation:** the specific change.
- **Comment:** two or three sentences that the user can paste into the review.

After the findings, list:

- **Cleared:** what you checked and found correct, and why.
- **Not checked:** what you could not check, and why.

Never invent a caller, an API, a file, or a number. A search that finds nothing is also a result. Say so.
