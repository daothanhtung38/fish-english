package vn.luma.services;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

/** Stable word-level edit distance. Both word indices are zero based. */
public final class DictationScorer {
    public static final String VERSION = "dictation-v1";
    private static final Pattern WORD = Pattern.compile("[\\p{L}\\p{N}]+(?:'[\\p{L}\\p{N}]+)*");
    private DictationScorer() {}

    public record Change(String kind, int index, int inputIndex, String word, String typed) {}
    public record Missing(int index, String word) {}
    public record Grade(int score, List<Change> diff, List<Missing> missing) {}

    public static List<String> words(String text) {
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFKC)
                .replace('’', '\'').replace('‘', '\'').replace('ʼ', '\'').toLowerCase(Locale.ROOT);
        return WORD.matcher(normalized).results().map(m -> m.group()).toList();
    }

    public static Grade grade(String reference, String answer, Set<Integer> hints) {
        var expected = words(reference);
        var actual = words(answer);
        int n = expected.size(), m = actual.size();
        if (n == 0 || hints.stream().anyMatch(i -> i < 0 || i >= n))
            throw new IllegalArgumentException("Invalid reference or hint index");
        // Retain two cost rows and one byte of backtracking information per pair.
        final byte MATCH = 0, REPLACE = 1, DELETE = 2, INSERT = 3;
        byte[][] path = new byte[n+1][m+1];
        int[] prev = new int[m+1], row = new int[m+1];
        for (int j=1; j<=m; j++) { prev[j]=j; path[0][j]=INSERT; }
        for (int i=1; i<=n; i++) {
            row[0]=i;
            path[i][0]=DELETE;
            for (int j=1; j<=m; j++) {
                boolean equal = expected.get(i-1).equals(actual.get(j-1));
                int best = prev[j-1] + (equal ? 0 : 1);
                byte dir = equal ? MATCH : REPLACE;
                if (prev[j]+1 < best) { best=prev[j]+1; dir=DELETE; }
                if (row[j-1]+1 < best) { best=row[j-1]+1; dir=INSERT; }
                row[j]=best;
                path[i][j]=dir;
            }
            int[] swap=prev; prev=row; row=swap;
        }
        int errors=prev[m], i=n, j=m;
        List<Change> diff=new ArrayList<>();
        List<Missing> missing=new ArrayList<>();
        while (i>0 || j>0) {
            byte op=path[i][j];
            if (op == INSERT) {
                j--;
                diff.add(new Change("extra",i,j,"",actual.get(j)));
            } else if (op == DELETE) {
                i--;
                diff.add(new Change("missing",i,j,expected.get(i),""));
                missing.add(new Missing(i,expected.get(i)));
            } else {
                i--; j--;
                boolean hinted = op == MATCH && hints.contains(i);
                if (hinted) errors++;
                diff.add(new Change(op == REPLACE ? "wrong" : hinted ? "hint" : "correct",
                        i,j,expected.get(i),actual.get(j)));
            }
        }
        Collections.reverse(diff);
        Collections.reverse(missing);
        return new Grade((int)Math.round(100.0 * Math.max(0,n-errors) / n), diff, missing);
    }
}
