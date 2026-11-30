package in.hisaab.common.security;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * One token bucket per key (an IP address, an email), all with the same limit. Only the most
 * recently used keys are kept, so memory stays bounded.
 */
// ponytail: in-memory, so each API instance counts separately and a restart resets the counts.
// Fine for one instance; move the buckets to Postgres or Redis if the API ever scales out.
public class BucketCache {

  private static final int MAX_TRACKED_KEYS = 10_000;

  /** Keeps only the most recently used entries. */
  private static final class LruMap extends LinkedHashMap<String, Bucket> {
    private static final long serialVersionUID = 1L;

    LruMap() {
      super(16, 0.75f, true); // true = order by last access
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<String, Bucket> eldest) {
      return size() > MAX_TRACKED_KEYS;
    }
  }

  private final Bandwidth bandwidth;
  private final Map<String, Bucket> buckets = new LruMap();

  public BucketCache(int attempts, Duration per) {
    this.bandwidth = Bandwidth.builder().capacity(attempts).refillGreedy(attempts, per).build();
  }

  /** Takes one token for {@code key}; the result says whether there was one to take. */
  public ConsumptionProbe tryConsume(String key) {
    Bucket bucket;
    synchronized (buckets) {
      bucket = buckets.computeIfAbsent(key, k -> Bucket.builder().addLimit(bandwidth).build());
    }
    return bucket.tryConsumeAndReturnRemaining(1);
  }
}
