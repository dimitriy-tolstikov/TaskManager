import { useEffect, useState } from "react";

import { listTags, type TagDto } from "@/lib/apiClient";

export function useTagList() {
  const [tags, setTags] = useState<TagDto[]>([]);

  useEffect(() => {
    void listTags().then(setTags);
  }, []);

  return { tags, setTags };
}
