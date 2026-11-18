// The shared site caret enhances this native textarea alongside every other editor.
export default function SmoothTextarea({className='',...props}) {
 return <textarea {...props} spellCheck={false} autoCorrect="off" autoCapitalize="off" className={'field '+className}/>;
}
