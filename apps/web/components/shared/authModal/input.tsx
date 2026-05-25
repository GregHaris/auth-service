'use client';

import { InputFieldProps } from '@/types/authModal.types';

const InputField = ({ type, name, id, label, placeholder }: InputFieldProps) => {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base text-zinc-300">
        {label}
      </label>
      <input
        type={type}
        name={name}
        id={id}
        placeholder={placeholder}
        className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-lg text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-600"
        required
      />
    </div>
  );
};

export default InputField;
