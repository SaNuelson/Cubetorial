import { MeshProps } from '@react-three/fiber';
import React, { useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { Vector3 } from 'three';

export function CubeletView({id, onCubeSelected, ...props}: {
    id: number,
    onCubeSelected: (id: number) => void
} & MeshProps) {
    const [hovered, setHovered] = useState(false);
    const [clicked, setClicked] = useState(false);

    const startPosition = useSharedValue(new Vector3());

    const handlePointerOver = () => {
        setHovered(true);
        onCubeSelected(id);
    };

    const handlePointerOut = () => {
        setHovered(false);
    };

    const handleClick = () => {
        setClicked(!clicked);
    };

    return (
        <mesh
            {...props}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
            scale={hovered ? 1 : 0.9}
        >
            <boxGeometry args={[1, 1, 1]}/>
            <meshStandardMaterial color={hovered ? 'hotpink' : (clicked ? 'blue' : 'orange')}/>
        </mesh>
    );
}
