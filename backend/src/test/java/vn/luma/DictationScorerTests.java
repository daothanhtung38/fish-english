package vn.luma;

import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static vn.luma.services.DictationScorer.*;
import java.util.*;

class DictationScorerTests {
    String reference="We meet at noon.";
    @Test void insertionDeletionAndSubstitutionAlignRemainingWords() {
        var result=grade(reference,"We meet noon",Set.of());
        assertThat(result.score()).isEqualTo(75);
        assertThat(result.missing()).containsExactly(new Missing(2,"at"));
        assertThat(result.diff()).extracting(Change::kind).containsExactly("correct","correct","missing","correct");
        assertThat(grade(reference,"WE MEET AT NOON!",Set.of()).score()).isEqualTo(100);
        var extra=grade(reference,"We meet at noon tomorrow",Set.of());
        assertThat(extra.score()).isEqualTo(75);
        assertThat(extra.diff().getLast().kind()).isEqualTo("extra");
        assertThat(grade(reference,"we met at noon",Set.of()).diff().get(1).kind()).isEqualTo("wrong");
        assertThat(grade("I’m here.", "Ｉ'm HERE!",Set.of()).score()).isEqualTo(100);
    }
    @Test void chargeOnlyMatchingHintsAndCapAtZero() {
        assertThat(grade(reference,reference,Set.of(3)).score()).isEqualTo(75);
        assertThat(grade(reference,"we meet at one",Set.of(3)).score()).isEqualTo(75);
        assertThat(grade(reference,"we meet noon",Set.of(2)).score()).isEqualTo(75);
        assertThat(grade(reference,"a b c d e",Set.of(1)).score()).isZero();
        assertThatThrownBy(()->grade("...","hello",Set.of())).isInstanceOf(IllegalArgumentException.class);
    }
}
