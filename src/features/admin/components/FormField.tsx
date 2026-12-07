import type {
	ChangeEvent,
	InputHTMLAttributes,
	ReactNode,
	SelectHTMLAttributes,
	TextareaHTMLAttributes,
} from "react";
import { createContext, useContext, useState } from "react";
import { cn } from "#/lib/utils";
import {
	controlAriaProps,
	type FieldRule,
	fieldErrorId,
	validateFields,
} from "../fieldA11y";

const controlClass = cn(
	"py-3 px-3.5 rounded-md border border-control-border text-sm",
	"bg-bg-card text-text-main w-full",
	"transition-[background-color,border-color] duration-150",
	"ease-out focus:outline-none focus:border-secondary",
	"focus:shadow-[0_0_0_3px_rgba(49,104,177,0.15)]",
);

/** Carries a field's id and error down to the control it wraps. */
const FieldContext = createContext<{ id?: string; error?: string }>({});

interface FieldProps {
	id: string;
	label: ReactNode;
	required?: boolean;
	/** Error text shown under the control and linked to it for screen readers. */
	error?: string;
	/** Spans both columns of the form grid. */
	wide?: boolean;
	children: ReactNode;
}

/** A labelled cell in the admin form grid. */
export function Field({
	id,
	label,
	required,
	error,
	wide,
	children,
}: FieldProps) {
	return (
		<FieldContext.Provider value={{ id, error }}>
			<div
				className={cn(
					"flex flex-col gap-1.5 relative",
					wide && "sm:col-span-2",
				)}
			>
				<label
					htmlFor={id}
					className="text-[13px] font-bold text-text-main flex justify-between items-center"
				>
					{label}
					{required && (
						<span className="text-primary text-[11px] font-semibold">
							(required)
						</span>
					)}
				</label>
				{children}
				{error && (
					<p
						id={fieldErrorId(id)}
						className="text-[13px] font-semibold text-red-700"
					>
						{error}
					</p>
				)}
			</div>
		</FieldContext.Provider>
	);
}

/** ARIA props linking the control to the enclosing Field's error, if any. */
function useFieldAria(props: { id?: string }) {
	const field = useContext(FieldContext);
	// Only the control the Field labels carries the error link.
	return props.id && props.id === field.id
		? controlAriaProps(field.id, field.error)
		: {};
}

export function TextInput({
	className,
	...props
}: InputHTMLAttributes<HTMLInputElement>) {
	const aria = useFieldAria(props);
	return <input className={cn(controlClass, className)} {...aria} {...props} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
	const aria = useFieldAria(props);
	return (
		<textarea
			className={cn(controlClass, "resize-y min-h-20")}
			{...aria}
			{...props}
		/>
	);
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
	const aria = useFieldAria(props);
	return <select className={controlClass} {...aria} {...props} />;
}

type StringKeys<T> = {
	[K in keyof T]: T[K] extends string ? K : never;
}[keyof T];

type ControlEvent = ChangeEvent<
	HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
>;

/**
 * One state object for a form, plus `bind(key)` which wires a text control's
 * `value`/`onChange` to that key, and per-field validation errors. Editing a
 * field clears its error; `validate` sets errors for the rules that fail and
 * moves focus to the first invalid control so its error is read out.
 */
export function useFormDraft<T extends object>(initial: () => T) {
	const [draft, setDraft] = useState(initial);
	const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
	const set = <K extends keyof T>(key: K, value: T[K]) => {
		setDraft((prev) => ({ ...prev, [key]: value }));
		setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
	};
	const bind = <K extends StringKeys<T>>(key: K) => ({
		value: draft[key] as string,
		onChange: (e: ControlEvent) => set(key, e.target.value as T[K]),
	});
	/** Returns true when every rule passes. `ids` maps each key to its control. */
	const validate = <K extends StringKeys<T> & string>(
		rules: Record<K, FieldRule>,
		ids: Record<K, string>,
	) => {
		const found = validateFields(draft as Record<K, string>, rules);
		setErrors(found as Partial<Record<keyof T, string>>);
		const firstInvalid = (Object.keys(rules) as K[]).find((k) => found[k]);
		if (firstInvalid) document.getElementById(ids[firstInvalid])?.focus();
		return !firstInvalid;
	};
	return { draft, set, bind, errors, validate };
}
