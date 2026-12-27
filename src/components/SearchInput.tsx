"use client";

import { TextInput, type TextInputProps } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import { useEffect, useRef } from "react";

type Props = Omit<TextInputProps, "value" | "onChange"> & {
  value: string;
  onSearch: (value: string) => void;
};

export function SearchInput({ value, onSearch, ...props }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const search = useDebouncedCallback(onSearch, 300);

  useEffect(() => {
    if (input.current && input.current !== document.activeElement) input.current.value = value;
  }, [value]);

  return (
    <TextInput
      ref={input}
      type="search"
      maxLength={100}
      leftSection={<IconSearch size={16} aria-hidden />}
      defaultValue={value}
      onChange={(event) => search(event.currentTarget.value)}
      {...props}
    />
  );
}
