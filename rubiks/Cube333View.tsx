import React, { useRef } from 'react';
import Cube333 from '@/rubiks/Cube333';
import { CubeletView } from '@/rubiks/CubeletView';

export default function Cube333View(props : {
    onCubeSelected: (id: number) => void
}) {
    const cubeRef = useRef(new Cube333());

    const mesh = cubeRef.current.getMesh();

    const cubelets = mesh.children.map((cubelet, idx) => {
        return (
            <CubeletView
                id={idx}
                key={idx}
                position={cubelet.position}
                onCubeSelected={props.onCubeSelected}
            />
        )
    });

    return (
        <>
            {cubelets}
        </>
    );
}
